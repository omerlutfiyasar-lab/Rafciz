import assert from "node:assert/strict";
import test from "node:test";
import {createServer} from "vite";
import {fileURLToPath} from "node:url";
test("portable backup preserves photo and placement; rejects unsafe or incompatible data",async()=>{
  const root=fileURLToPath(new URL("..",import.meta.url));
  const vite=await createServer({appType:"custom",configFile:false,root,server:{middlewareMode:true}});
  try{
    const {parseDesignBackup}=await vite.ssrLoadModule("/lib/design-backup.ts");
    const data={wallW:420,wallH:260,leftWallW:300,rightWallW:300,leftWall:true,rightWall:false,mods:[{id:1,type:"wall",name:"Üst dolap",w:80,h:72,d:35,color:"#eeeae1",doors:2,shelves:2,drawers:0,drawerZone:"bottom",offset:0,wall:"back",photoX:20,photoY:10}]};
    const photo="data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+aZWkAAAAASUVORK5CYII=";
    const backup={format:"rafciz-design",version:1,kind:"room",name:"Duvarım",data,photo};
    assert.deepEqual(parseDesignBackup(JSON.parse(JSON.stringify(backup)),"room"),{kind:"room",name:"Duvarım",data,photo});
    const rack={kind:"single",w:90,h:240,d:35,t:1.8,back:true,plinth:true,plinthH:8,tone:"#8a4d27",angle:22,shelves:[{gap:34,angle:0}],photoPlacement:{x:22,y:10,scale:48,turn:18,tone:"#8a4d27"}};
    const rackBackup={...backup,kind:"rack",name:"Fotoğraflı raf",data:rack};
    assert.deepEqual(parseDesignBackup(rackBackup,"rack"),{kind:"rack",name:"Fotoğraflı raf",data:rack,photo});
    assert.throws(()=>parseDesignBackup({...rackBackup,data:{...rack,photoPlacement:{...rack.photoPlacement,x:Infinity}}},"rack"));
    assert.throws(()=>parseDesignBackup({...backup,version:2},"room"));
    assert.throws(()=>parseDesignBackup(backup,"cabinet"));
    assert.throws(()=>parseDesignBackup({...backup,photo:"https://example.com/tracker.png"},"room"));
    assert.throws(()=>parseDesignBackup({...backup,photo:"data:image/svg+xml;base64,AAAA"},"room"));
    assert.throws(()=>parseDesignBackup({...backup,data:{...data,wallW:-1}},"room"));
  }finally{await vite.close()}
});
