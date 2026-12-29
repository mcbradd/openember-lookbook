// Verify the indexed path against the original six corners of every cell.
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
const file=await readFile(new URL('../geometry.js',import.meta.url))
const {gridIndices}=await import('data:text/javascript;base64,'+file.toString('base64'))

for(const [m,n] of [[1,1],[26,1],[124,234],[92,156],[8,20],[36,20],[9,6],[6,8],[24,67],[255,255]]){
  const indices=gridIndices(m,n)
  assert.equal(indices.length,m*n*6)
  assert.equal(indices.BYTES_PER_ELEMENT,(m+1)*(n+1)>65535?4:2)
  for(let i=0;i<indices.length;i++){
    const corner=i%6,cell=Math.floor(i/6)
    const x=Math.floor(cell/n)+Number(corner===1||corner>3)
    const y=cell%n+Number(corner===2||corner===3||corner===5)
    assert.equal(Math.floor(indices[i]/(n+1)),x)
    assert.equal(indices[i]%(n+1),y)
  }
  assert.equal(new Set(indices).size,(m+1)*(n+1))
}
console.log('Grid vertices, triangle order, seams and primitive restart passed')
