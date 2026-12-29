import { createCapturedFilm } from '../capture/film.js'
import { woodlandWeather } from '../capture/woodland-weather.js'

export async function createFilm(context) {
  const film = await createCapturedFilm(context, 'forest-delivery', [20, 90, 180])
  const weather = woodlandWeather(context.THREE,film.scene)
  return {
    ...film,
    handlesIntensity: true,
    update(pose) {
      const frame=pose.presentationFrame??pose.frame
      const sample={...pose,frame,localTime:(frame-pose.shot*80)/16}
      film.update(sample)
      weather.update(sample,Math.max(0,Math.min(2,pose.intensity??1)))
    },
    dispose() { weather.dispose(); film.dispose() }
  }
}
