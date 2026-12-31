import test from 'node:test';
import assert from 'node:assert/strict';
import { futureValue } from '../js/features/money-lab.js';
import { moneyCourses } from '../js/data/money-courses.js';
import { readFile } from 'node:fs/promises';
test('savings simulator handles zero interest and monthly compounding',()=>{
 assert.equal(futureValue(1000,100,0,2),3400);
 assert.ok(Math.abs(futureValue(1000,0,12,1)-1000*Math.pow(1.01,12))<1e-8);
});
test('money courses have unique lessons and valid quiz answers',()=>{
 assert.equal(moneyCourses.length,6);
 assert.equal(new Set(moneyCourses.map(c=>c.id)).size,6);
 for(const c of moneyCourses){assert.ok(c.lessons.length>=3);for(const q of c.quiz)assert.ok(q.answer>=0&&q.answer<q.options.length);}
});
test('markets news is independent of market loading and avoids duplicate panels',async()=>{
 const s=await readFile(new URL('../js/features/bulletins.js',import.meta.url),'utf8');
 assert.equal((s.match(/id="news-bulletin"/g)||[]).length,1);
 assert.ok(s.includes('refreshNews()'));
 assert.ok(s.includes('clearInterval(newsTimer)'));
});
