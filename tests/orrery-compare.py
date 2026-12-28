"""Read PNGs from orrery.cjs. Requires numpy, OpenCV and FFmpeg."""
import json
import subprocess
import sys
from collections import defaultdict

import cv2 as cv
import numpy as np

cv.setNumThreads(2)
KEYS = (0, 48, 96, 132, 156, 168, 180, 192, 204, 228, 264, 359)
WIDTH, HEIGHT = 1920, 1080


def verify_master(path):
    info = subprocess.check_output([
        'ffprobe', '-v', 'error', '-show_streams', '-show_format', '-of', 'json', path
    ], stdin=subprocess.DEVNULL)
    metadata = json.loads(info)
    video, = metadata['streams']
    assert video['codec_type'] == 'video'
    assert (video['width'], video['height']) == (WIDTH, HEIGHT)
    assert video['avg_frame_rate'] == '24/1' and video['r_frame_rate'] == '24/1'
    assert int(video['nb_frames']) == 360 and float(metadata['format']['duration']) == 15
    assert video['color_space'] == 'bt709'


def capture(frame, width=960):
    size = int.from_bytes(sys.stdin.buffer.read(4), 'little')
    if not 0 < size <= width*width*4:
        raise ValueError(f'Frame {frame}: invalid length {size}')
    raw = sys.stdin.buffer.read(size)
    if len(raw) != size:
        raise EOFError(f'Frame {frame}: read {len(raw)} of {size} bytes')
    image = cv.imdecode(np.frombuffer(raw, np.uint8), cv.IMREAD_COLOR)
    if image is None:
        raise ValueError(f'Frame {frame}: invalid PNG of {len(raw)} bytes')
    return image


def luma(image):
    return cv.transform(image.astype('float32'), np.array([[.0722, .7152, .2126]], 'float32'))


def ssim(a, b):
    # Standard 11-pixel Gaussian window, sigma 1.5, 8-bit luma.
    def mean(x):
        return cv.GaussianBlur(x, (11, 11), 1.5)
    x, y = mean(a), mean(b)
    xx, yy, xy = x*x, y*y, x*y
    cov = mean(a*b) - xy
    variance = mean(a*a + b*b) - xx - yy
    return (2*xy + 6.5025)*(2*cov + 58.5225) / ((xx + yy + 6.5025)*(variance + 58.5225))


def compare(path, smoke):
    verify_master(path)
    scores = defaultdict(list)
    motion = []
    previous = first = None
    delayed = []
    with subprocess.Popen([
        'ffmpeg', '-nostdin', '-v', 'error', '-i', path, '-map', '0:v:0', '-fps_mode', 'passthrough',
        '-f', 'rawvideo', '-pix_fmt', 'bgr24', 'pipe:1'
    ], stdin=subprocess.DEVNULL, stdout=subprocess.PIPE) as decoder:
        for frame in range(360):
            raw = decoder.stdout.read(WIDTH * HEIGHT * 3)
            master = np.frombuffer(raw, np.uint8).reshape(HEIGHT, WIDTH, 3)
            if smoke and frame not in KEYS:
                continue
            browser = capture(frame)
            ref = cv.resize(master, (960, 540), interpolation=cv.INTER_AREA)
            assert browser.shape == ref.shape
            a, b = luma(ref), luma(browser)
            score = ssim(a, b)
            scores['ssim'].append(float(score.mean()))
            scores['rgb_mae'].append(float(cv.absdiff(ref, browser).mean()))
            scores['tiles'].append(score.reshape(4, 135, 6, 160).mean(axis=(1, 3)))
            # Delay the reference by one second, or one key in the smoke check.
            if delayed and (smoke or len(delayed) == 24):
                scores['shift'].append(float(ssim(delayed.pop(0), b).mean()))
            delayed.append(a)
            if frame in KEYS:
                full = capture(frame, WIDTH)
                assert full.shape == master.shape
                scores['full'].append(float(ssim(luma(master), luma(full)).mean()))
            if not smoke:
                if previous is None:
                    first = a, b
                else:
                    motion.append(change(previous, (a, b)))
                previous = a, b
        assert not decoder.stdout.read(1) and decoder.wait() == 0
    if not smoke:
        motion.append(change(previous, first))  # frame 359 -> 0
    return scores, motion


def change(previous, current):
    # Spatial smoothing suppresses fine grain and subpixel sampling differences.
    def delta(i):
        return cv.GaussianBlur(current[i] - previous[i], (7, 7), 1.5)
    a, b = delta(0), delta(1)
    ref, actual = np.linalg.norm(a), np.linalg.norm(b)
    return [ref, actual, float(np.sum(a*b) / max(1e-6, ref*actual))]


def report(scores, motion):
    frames = range(360) if motion else KEYS
    s = np.asarray(scores['ssim'])
    print('960x540 frames', len(s), 'SSIM min/p05/median', np.percentile(s, [0, 5, 50]).round(5))
    print('RGB mean absolute error', round(np.mean(scores['rgb_mae']), 3))
    print('Worst frames', [(frames[i], round(float(s[i]), 5)) for i in s.argsort()[:10]])
    print('Median tile SSIM, top to bottom', np.median(scores['tiles'], axis=0).round(4), sep='\n')
    print('1920x1080 SSIM', dict(zip(KEYS, np.round(scores['full'], 5).tolist())))
    shifted = np.median(scores['shift'])
    print('Delayed master SSIM median', round(shifted, 5))
    if motion:
        ref, actual, alignment = np.array(motion).T
        ratio = actual / ref
        print('Motion magnitude ratio min/median/max', np.percentile(ratio, [0, 50, 100]).round(4))
        print('Motion alignment min/median', np.percentile(alignment, [0, 50]).round(4))
        print('Lowest alignment after frames', alignment.argsort()[:10])
        print('Wrap ratio and alignment', round(ratio[-1], 4), round(alignment[-1], 4))
        assert np.all(ref > 0) and np.all(actual > 0), 'Frozen frame pair'
        assert np.median(alignment) > .5, 'Motion does not follow master'
    assert np.median(s) > shifted, 'Delayed reference scored as well as aligned reference'
    assert np.median(s) >= .95, 'Median SSIM below target'


if __name__ == '__main__':
    report(*compare(sys.argv[1], '--smoke' in sys.argv))
