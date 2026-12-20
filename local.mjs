import './build.mjs'
import {createServer} from 'node:http'
const {default:server}=await import('./worker/index.js')
createServer(async(req,res)=>{
 try{
 const body=['GET','HEAD'].includes(req.method)?{}:{body:req,duplex:'half'}
 const result=await server.fetch(new Request('http://localhost:3000'+req.url,{method:req.method,headers:req.headers,...body}),process.env)
 res.writeHead(result.status,Object.fromEntries(result.headers));res.end(Buffer.from(await result.arrayBuffer()))
 }catch{res.writeHead(500);res.end()}
}).listen(Number(process.env.PORT)||3000,'0.0.0.0',()=>console.log('http://localhost:3000'))
