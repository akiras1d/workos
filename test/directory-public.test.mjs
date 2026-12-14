import test from 'node:test';
import assert from 'node:assert/strict';
import {safeDirectoryQuery,restoreSafeDirectoryRows} from '../public/directory-public.js';

test('preview directory projection excludes credentials while preserving profile data',()=>{
 const path=safeDirectoryQuery(500),query=new URL('https://example.test'+path).searchParams;
 const select=query.get('select');
 assert.match(select,/p_model:profile->model/);
 assert.match(select,/p_pop_ids:profile->pop_ids/);
 assert.doesNotMatch(select,/password|login/i);
 assert.equal(query.get('offset'),'500');
 const restored=restoreSafeDirectoryRows([{notion_id:'eq-1',kind:'equipamento',name:'AP',p_model:'Loco M5',p_pop_ids:['pop-1']}]);
 assert.deepEqual(restored,[{notion_id:'eq-1',kind:'equipamento',name:'AP',profile:{model:'Loco M5',pop_ids:['pop-1']}}]);
 assert.equal('password' in restored[0].profile,false);
});
