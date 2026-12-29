import {loadStage,atmosphere} from './base/stage.js'
import {walker,dust} from './base/flats.js'
import {stationHorizon} from './base/desert.js'
import {brine} from './base/brine.js'

export async function createShot(context) {
  const stage=await loadStage(context,'flats')
  stationHorizon(stage)
  const walk=walker(stage),water=brine(stage),sand=dust(stage),sky=atmosphere(stage)
  const {scene,camera,orbitTarget,renderer}=stage
  const offset=new stage.T.Vector3()
  return {scene,camera,orbitTarget,
    update(pose){stage.update(pose);walk(pose.frame);water(pose);sand(pose);sky(pose)},
    render(){
      if(camera.position.y<.22){
        offset.copy(camera.position).sub(orbitTarget);const radius=offset.length()
        offset.y=0;offset.setLength(Math.sqrt(Math.max(0,radius*radius-(.22-orbitTarget.y)**2)))
        camera.position.copy(orbitTarget).add(offset);camera.position.y=.22
        camera.lookAt(orbitTarget)
      }
      renderer.render(scene,camera)
    },dispose:stage.dispose}
}
