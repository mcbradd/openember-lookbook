import {loadStage,atmosphere} from './base/stage.js'
import {walker,dust} from './base/flats.js'
import {stationHorizon} from './base/desert.js'
import {brine} from './base/brine.js'

export async function createShot(context) {
  const stage=await loadStage(context,'flats')
  stationHorizon(stage)
  const walk=walker(stage),water=brine(stage),sand=dust(stage),sky=atmosphere(stage)
  const {scene,camera,orbitTarget}=stage
  return {scene,camera,orbitTarget,eyeFloor:.68,
    update(pose){stage.update(pose);walk(pose.frame);water(pose);sand(pose);sky(pose)},
    render(){stage.renderer.render(scene,camera)},dispose:stage.dispose}
}
