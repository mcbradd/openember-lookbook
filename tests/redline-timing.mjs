// Exercise the independent 2400 Hz audit with steering at the wrong time.
// The wrapped motion module keeps the original wheel phases and tire forces.
import assert from 'node:assert/strict'
import {readFileSync,writeFileSync,unlinkSync,mkdtempSync,rmdirSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {fileURLToPath} from 'node:url'
import {spawnSync} from 'node:child_process'

const source=readFileSync(process.argv[2]||new URL('../redline-motion.js',import.meta.url))
const url='data:text/javascript;base64,'+source.toString('base64')
const test=fileURLToPath(new URL('./redline-force.mjs',import.meta.url))
const work=mkdtempSync(join(tmpdir(),'redline-timing-'))
try{
  for(const [label,start,end,expr] of [
    ['reverse',284,287,'571-f'],['advance',284,287,'f+1'],
    ['hold285',276,285,'285'],['hold322',300,318,'322']
  ]){
    const temporary=join(work,label+'.mjs')
    writeFileSync(temporary,`
      export * from '${url}'
      import {redlineMotion as original} from '${url}'
      export function redlineMotion(time){
        const m=original(time),f=24*time
        if(f>=${start}&&f<=${end})m.wheelSteer=original((${expr})/24).wheelSteer
        return m
      }`,{flag:'wx'})
    try{
      const result=spawnSync(process.execPath,[test,temporary],{encoding:'utf8'})
      assert.equal(result.status,1)
      assert.match(result.stderr,/front rolling error m\/s.*time over limit/)
      console.log(label,result.stderr.split('\n').find(x=>x.startsWith('front rolling error')))
    }finally{unlinkSync(temporary)}
  }
}finally{rmdirSync(work)}
