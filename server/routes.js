import {fixture} from '../shared/fixture.js'
import {windowFor} from '../shared/quiz.js'
import {answer} from './questions.js'
import {clean,check,cursor,limit} from './validation.js'
export function routes({app,db,journal,quiz,chat,publish,model,fan,admin,tick}){
  function state(){
    const last=journal.latest()
    return {...fixture,live:true,simulated:true,cycle:last.cycle,innings:last.innings,score:last.score,seq:last.seq,lastBall:last,nextOver:windowFor(last),ai:model.enabled?'model configured':'stats'}
  }
  app.get('/api/health',(_,res)=>res.json({status:'ok'}))
  app.get('/api/matches',(_,res)=>res.json({matches:[state()]}))
  const prefix='/api/matches/:id'
  app.param('id',(req,res,next,id)=>{check(id===fixture.id,404,'Match not found.');next()})
  app.get(prefix,(_,res)=>{
    const match=state()
    res.json({match,balls:journal.current(match.cycle),summaries:journal.summaries(match.cycle),leaderboard:quiz.board(),chat:chat.history()})
  })
  app.get(prefix+'/balls',(req,res)=>{
    const since=cursor(req.query.since)
    res.json({balls:journal.since(since)})
  })
  app.get(prefix+'/leaderboard',(_,res)=>res.json({leaderboard:quiz.board()}))
  app.get(prefix+'/predictions',fan,(req,res)=>res.json({predictions:quiz.history(req.user.id)}))
  app.post(prefix+'/predictions',fan,(req,res)=>{
    const prediction=db.atomic(()=>quiz.enter(req.user.id,journal.latest(),req.body||{}))
    res.json({prediction})
    publish({type:'leaderboard',leaderboard:quiz.board()})
  })
  app.get(prefix+'/chat',(_,res)=>res.json({chat:chat.history()}))
  app.post(prefix+'/chat',fan,async(req,res)=>{
    const message=await chat.post(req.user,req.body?.text)
    publish(message)
    res.json({message})
  })
  const askLimit=limit(20,60000)
  app.post(prefix+'/ask',async(req,res)=>{
    askLimit(req.ip)
    const question=clean(req.body?.question)
    const balls=journal.current()
    res.json({answer:await answer(model,balls,question),seq:balls.at(-1).seq})
  })
  app.post(prefix+'/simulate',fan,admin,(_,res)=>res.json({ball:tick(true)}))
}
