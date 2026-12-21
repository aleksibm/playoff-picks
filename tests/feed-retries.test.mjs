import test from 'node:test';
import assert from 'node:assert/strict';
import { retryRequest, createFeedRetries } from '../feed-retries.mjs';

test('a transient GET has three retries with fresh reads and backoff, then returns the final response',async()=>{
  const waits=[],statuses=[408,429,503,502];
  const result=await retryRequest(async()=>new Response(null,{status:statuses.shift()}),
    get=>get('fixture'),ms=>waits.push(ms));
  assert.equal(result.status,502);
  assert.deepEqual(waits,[1000,2000,4000]);
  assert.equal(statuses.length,0);
});

test('retry a timeout during the body read and respect provider throttling',async()=>{
  let calls=0;
  const waits=[];
  const data=await retryRequest(async()=>{
    calls++;
    if(calls===1)return new Response(null,{status:429,headers:{'Retry-After':'12'}});
    if(calls===2)return {text(){throw new DOMException('timeout','TimeoutError');}};
    return new Response('ok');
  },async get=>(await get('fixture')).text(),ms=>waits.push(ms));
  assert.equal(data,'ok');
  assert.deepEqual(waits,[12000,2000]);
});

test('non-transient responses and validation failures do not trigger immediate retries',async()=>{
  const unexpected=()=>assert.fail('unexpected retry');
  const response=await retryRequest(async()=>new Response(null,{status:400}),get=>get('fixture'),unexpected);
  assert.equal(response.status,400);
  await assert.rejects(retryRequest(async()=>new Response('invalid'),async get=>(await get('fixture')).json(),unexpected),SyntaxError);
});

test('delayed retries are per feed, bounded, and cancelled by manual success or shutdown',async()=>{
  let now=0;
  const pending=new Set(),times=[];
  const retries=createFeedRetries({now:()=>now,setTimer(fn,delay){
    const timer={fn,due:now+delay};pending.add(timer);return timer;
  },clearTimer:timer=>pending.delete(timer)});
  function fail(){retries.failed('roster',fail);}
  fail();fail();
  retries.failed('standings',()=>assert.fail('cancelled'));
  assert.equal(pending.size,2);
  retries.clear('standings');
  for(let i=0;i<3;i++){
    const [timer]=pending;
    pending.delete(timer);
    now=timer.due;times.push(now/60000);
    await timer.fn();
  }
  assert.deepEqual(times,[5,15,30]);
  assert.equal(pending.size,0);
  fail();
  const [late]=pending;
  retries.stop();
  late.fn();
  fail();
  assert.equal(pending.size,0);
});
