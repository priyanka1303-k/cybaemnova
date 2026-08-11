const t=e=>e?e.full_name==="[Deleted User]"||(e.email||"").endsWith("@removed.local"):!1,l=e=>(e||[]).filter(r=>!t(r));export{l as filterActiveUsers,t as isDeletedUser};
