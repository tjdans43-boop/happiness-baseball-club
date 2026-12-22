import {test} from 'node:test'
import assert from 'node:assert/strict'
import {projectBatting,parseCell,derive} from '../lib/batting.mjs'

test('6이닝 경기의 승인 기록을 다시 읽을 때 타수와 안타를 재계산한다',()=>{
 const plays={
  1:{1:'좌안',2:'3땅 실책',5:'2땅(야선)'},
  2:{1:'삼진',2:'3땅 실책',5:'투플'},
  3:{1:'3땅 실책',2:'삼진',6:'좌안'},
  4:{1:'1플',3:'삼진',6:'4구'},
  5:{1:'중안(1타점)',3:'유땅',6:'2루타(1타점)'},
  6:{1:'중플',3:'삼진',6:'삼진'},
  7:{2:'3땅',4:'중플',6:'우플'},
  8:{2:'1땅',4:'유땅 실책',6:'삼진'},
  9:{2:'4구, 득점',4:'유땅(야선)'}
 }
 const game={plays:structuredClone(plays),records:{}}
 projectBatting(game)
 assert.deepEqual(game.plays,plays)
 const rows=Object.values(game.records).map(({b})=>[b[0],b[1]+b[2]+b[3]+b[4],b[5]])
 assert.deepEqual(rows,[[3,1,0],[3,0,0],[3,1,0],[2,0,0],[3,2,2],[3,0,0],[3,0,0],[3,0,0],[1,0,0]])
 assert.equal(game.records[9].b[6],1)
 assert.equal(game.records[9].b[11],1)
})
test('타구 설명과 별도 타석을 구분한다',()=>{
 for(const s of ['3땅 실책','유땅, 실책','2땅(야선)','유땅（야수선택）','실책','야선','야수선택','중플(실책)']){
  assert.equal(derive({1:s}).b[0],1,s)
 }
 for(const s of ['3땅\n실책','유땅(야선)\n유땅 실책','좌안, 2루타','3땅, 삼진','삼진, 실책']){
  assert.equal(derive({1:s}).b[0],2,s)
 }
 assert.deepEqual(parseCell('유땅(야선), 도루, 득점').b,[1,0,0,0,0,0,0,0,0,1,0,1])
 assert.deepEqual(derive({1:'3땅 기타'}).missed,['1'])
})
