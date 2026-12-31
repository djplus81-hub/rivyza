import {test} from "node:test";
import assert from "node:assert/strict";
import {createChessGame,chessView,chessLegalMove,applyChessMove,drawClaimAvailable,processChessCommand,reconcileChessPlayers,validateChessSnapshot,validChessRequest} from "../app/ChessGame.mjs";

function move(g,from,to,promotion){const result=applyChessMove(g,from,to,promotion);assert.ok(result,from+to+(promotion||""));return result;}
function sequence(g,list){for(const uci of list)g=move(g,uci.slice(0,2),uci.slice(2,4),uci[4]);return g;}
const ready=(fen)=>({...createChessGame("g",fen),players:["white","black"],names:["White","Black"],online:[true,true],started:true});
const online=new Set(["white","black","watcher"]);
const cmd=(g,kind,others={})=>({id:g.id,requestId:"r",rev:g.rev,kind,...others});
const actor=id=>({id,name:id});
const cycle=["g1f3","g8f6","f3g1","f6g8"];

test("starting position: all white legal destinations, no blocked bishop/rook moves, no illegals",()=>{
 let g=createChessGame("test");
 const v=chessView(g);
 assert.equal(v.legal.length,20);
 assert.deepEqual(v.legal.filter(m=>m.from==="e2").map(m=>m.to).sort(),["e3","e4"]);
 assert.deepEqual(v.legal.filter(m=>m.from==="g1").map(m=>m.to).sort(),["f3","h3"]);
 assert.deepEqual(v.legal.filter(m=>m.from==="f1"),[]);
 assert.equal(applyChessMove(g,"e2","e5"),null);
 assert.equal(applyChessMove(g,"e7","e5"),null);
 g=move(g,"e2","e4");assert.equal(chessView(g).turn,"b");
 assert.ok(validateChessSnapshot(g));
});

test("host command: authentic actor eligibility, revision/id, seat exclusivity, current turn and legal moves",()=>{
 let g=createChessGame("g");
 const available=new Set(["white","black"]);
 assert.equal(processChessCommand(g,actor("watcher"),available,cmd(g,"claim",{seat:0})).error,"camera");
 let r=processChessCommand(g,actor("white"),available,cmd(g,"claim",{seat:0}));assert.equal(r.ok,true);g=r.game;
 assert.equal(processChessCommand(g,actor("white"),available,cmd(g,"claim",{seat:1})).error,"seat");
 assert.equal(processChessCommand(g,actor("black"),available,cmd(g,"claim",{seat:0})).error,"seat");
 r=processChessCommand(g,actor("black"),available,cmd(g,"claim",{seat:1}));assert.equal(r.ok,true);g=r.game;
 assert.equal(g.started,true);
 assert.equal(processChessCommand(g,actor("black"),available,cmd(g,"move",{from:"e7",to:"e5"})).error,"turn");
 assert.equal(processChessCommand(g,actor("white"),available,{...cmd(g,"move",{from:"e2",to:"e4"}),rev:g.rev-1}).error,"stale");
 assert.equal(processChessCommand(g,actor("white"),available,{...cmd(g,"move",{from:"e2",to:"e4"}),id:"old"}).error,"stale");
 assert.equal(processChessCommand(g,actor("white"),available,cmd(g,"move",{from:"e2",to:"e5"})).error,"invalid");
 assert.equal(processChessCommand(g,actor("white"),available,cmd(g,"move",{from:"e2",to:"e4"})).ok,true);
 assert.equal(validChessRequest(cmd(g,"move",{from:"e2",to:"e4",promotion:"k"})),false);
});

test("late join snapshot and reconnect: idle chair releases; started game pauses and restores seat",()=>{
 let g=createChessGame("g");
 g=processChessCommand(g,actor("white"),online,cmd(g,"claim",{seat:0})).game;
 let released=reconcileChessPlayers(g,new Set(["black"]));
 assert.equal(released.players[0],null);
 g=processChessCommand(g,actor("black"),online,cmd(g,"claim",{seat:1})).game;
 g=processChessCommand(g,actor("white"),online,cmd(g,"move",{from:"e2",to:"e4"})).game;
 let paused=reconcileChessPlayers(g,new Set(["white","watcher"]));
 assert.deepEqual(paused.players,["white","black"]);assert.deepEqual(paused.online,[true,false]);
 assert.equal(processChessCommand(paused,actor("white"),new Set(["white","watcher"]),cmd(paused,"move",{from:"d2",to:"d4"})).error,"paused");
 let resumed=reconcileChessPlayers(paused,online);assert.deepEqual(resumed.online,[true,true]);
 assert.equal(processChessCommand(resumed,actor("black"),online,cmd(resumed,"move",{from:"e7",to:"e5"})).ok,true);
 const copy=JSON.parse(JSON.stringify(resumed));assert.ok(validateChessSnapshot(copy));
 assert.equal(chessView(copy).fen,chessView(resumed).fen);
 assert.equal(validateChessSnapshot({...copy,moves:["a1a8"]}),false);
 assert.equal(validateChessSnapshot({...copy,players:["white","white"]}),false);
});

test("checkmates and pinned/check evasion cannot move into check",()=>{
 let g=sequence(ready(),["f2f3","e7e5","g2g4","d8h4"]);
 assert.deepEqual(g.result,{kind:"checkmate",winner:"b"});
 assert.equal(chessView(g).legal.length,0);
 assert.equal(applyChessMove(g,"a2","a3"),null);
 let pinned=ready("4r1k1/8/8/8/8/8/4R3/4K3 w - - 0 1");
 const options=chessView(pinned).legal.filter(m=>m.from==="e2");
 assert.ok(options.every(m=>m.to[0]==="e"));
 assert.ok(!options.some(m=>m.to==="d2"));
});

test("castling both sides valid; through check prohibited",()=>{
 const start=ready("r3k2r/8/8/8/8/8/8/R3K2R w KQkq - 0 1");
 const first=chessView(start).legal.filter(m=>m.from==="e1").map(m=>m.to);
 assert.ok(first.includes("c1")&&first.includes("g1"));
 let castle=move(start,"e1","g1"),b=chessView(castle).board;
 assert.equal(b[7][6].type,"k");assert.equal(b[7][5].type,"r");
 assert.equal(b[7][7],null);
 const check=ready("r3k2r/8/8/8/8/5r2/8/R3K2R w KQkq - 0 1");
 assert.ok(!chessView(check).legal.some(m=>m.from==="e1"&&m.to==="g1"));
 assert.equal(applyChessMove(check,"e1","g1"),null);
});

test("en passant appears as a legal capture on empty destination and expires after one ply",()=>{
 let g=sequence(ready(),["e2e4","a7a6","e4e5","d7d5"]);
 const m=chessView(g).legal.find(m=>m.from==="e5"&&m.to==="d6");
 assert.ok(m?.capture);let captured=move(g,"e5","d6");
 const b=chessView(captured).board;
 assert.equal(b[2][3].type,"p");assert.equal(b[3][3],null);
 g=sequence(g,["a2a3","a6a5"]);assert.equal(chessLegalMove(g,"e5","d6"),null);
});

test("promotion requires explicit queen/rook/bishop/knight selection",()=>{
 let g=ready("7k/P7/8/8/8/8/8/7K w - - 0 1");
 assert.deepEqual(chessView(g).legal.filter(m=>m.from==="a7"&&m.to==="a8").map(x=>x.promotion).sort(),["b","n","q","r"]);
 assert.equal(applyChessMove(g,"a7","a8"),null);
 for(const p of ["q","r","b","n"])assert.equal(chessView(move(g,"a7","a8",p)).board[0][0].type,p);
});

test("stalemate and material draws",()=>{
 // Qb6 makes the black king (a8) unable to move, without checking.
 let g=ready("k7/3Q4/2K5/8/8/8/8/8 w - - 0 1");
 g=move(g,"d7","b7");assert.deepEqual(g.result,{kind:"checkmate",winner:"w"});
 const stalemate=move(ready("k7/8/2K5/8/3Q4/8/8/8 w - - 0 1"),"d4","b6");
 assert.deepEqual(stalemate.result,{kind:"stalemate",winner:null});
 const insufficient=move(ready("7k/8/8/8/8/8/6r1/6KB w - - 0 1"),"g1","g2");
 assert.deepEqual(insufficient.result,{kind:"insufficient",winner:null});
});

test("threefold: the current and prospective third occurrence may be claimed, fivefold automatic",()=>{
 let g=ready();g=sequence(g,cycle);assert.equal(drawClaimAvailable(g),null);
 g=sequence(g,cycle.slice(0,3));assert.equal(drawClaimAvailable(g),null);
 assert.equal(drawClaimAvailable(g,{from:"f6",to:"g8"}),"claimThreefold");
 let claimed=processChessCommand(g,actor("black"),online,cmd(g,"claimDraw",{from:"f6",to:"g8"}));assert.equal(claimed.ok,true);assert.equal(claimed.game.result.kind,"claimThreefold");
 g=move(g,"f6","g8");assert.equal(g.result,null);assert.equal(drawClaimAvailable(g),"claimThreefold");
 claimed=processChessCommand(g,actor("white"),online,cmd(g,"claimDraw"));assert.equal(claimed.game.result.kind,"claimThreefold");
 g=sequence(g,cycle);assert.equal(g.result,null);
 g=sequence(g,cycle);assert.deepEqual(g.result,{kind:"fivefold",winner:null});
});

test("50-move claim and automatic 75-move draw; checkmate precedence",()=>{
 let g=ready("6k1/8/8/8/8/8/8/R5K1 w - - 99 50");
 assert.equal(drawClaimAvailable(g),null);
 assert.equal(drawClaimAvailable(g,{from:"a1",to:"a2"}),"claimFifty");
 g=move(g,"a1","a2");assert.equal(drawClaimAvailable(g),"claimFifty");assert.equal(g.result,null);
 const auto=move(ready("6k1/8/8/8/8/8/8/R5K1 w - - 149 75"),"a1","a2");
 assert.equal(auto.result.kind,"seventyFive");
 const mate=move(ready("k7/3Q4/2K5/8/8/8/8/8 w - - 149 75"),"d7","b7");
 assert.equal(mate.result.kind,"checkmate");
});

test("draw by agreement and resignation, only seated player can agree/resign",()=>{
 let g=ready();let r=processChessCommand(g,actor("white"),online,cmd(g,"offerDraw"));assert.equal(r.ok,true);g=r.game;
 assert.equal(processChessCommand(g,actor("white"),online,cmd(g,"acceptDraw")).error,"offer");
 assert.equal(processChessCommand(g,actor("watcher"),online,cmd(g,"acceptDraw")).error,"seat");
 r=processChessCommand(g,actor("black"),online,cmd(g,"acceptDraw"));assert.equal(r.game.result.kind,"agreement");
 g=ready();r=processChessCommand(g,actor("black"),online,cmd(g,"resign"));assert.deepEqual(r.game.result,{kind:"resign",winner:"w"});
});
