// Compatibility projection for previews before the redacted RPC is installed.
// Never add login or password to this list.
export const safeProfileFields=Object.freeze([
 'version','version_schema','asset','serial','type','manufacturer','model','ip','mac','ssh','accessPort','clients','location','link','status','pop_ids','sector_ids','department_ids','responsible_ids','installed','warranty',
 'birthday','residence','phone','registration','workplace','manager_ids','collaborator_ids','managed_sector_ids',
 'priority','category','impact','origin','description','opened','completed','equipment_ids','occurrence_ids','task_ids',
 'technology','region','download','upload','unit','price','punctual_price','notes','charge_type','branches','printed',
 'tags','featured','access','difficulty','reviewed','city'
]);
const columns=['notion_id','kind','name','subtitle','code','status','notion_url','notion_edited_at','synced_at'];
export function safeDirectoryQuery(offset){
 const select=[...columns,...safeProfileFields.map(field=>'p_'+field+':profile->'+field)].join(',');
 return '/rest/v1/workos_directory?'+new URLSearchParams({select,order:'notion_id',limit:'500',offset:String(offset)});
}
export function restoreSafeDirectoryRows(rows){return rows.map(row=>{
 const profile={};for(const field of safeProfileFields){if('p_'+field in row){profile[field]=row['p_'+field];delete row['p_'+field]}}
 return {...row,profile};
})}
