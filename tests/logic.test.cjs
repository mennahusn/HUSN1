// Dependency-free tests of the real app's state and grading logic.
// The lightweight DOM mock does not test visual layout or browser audio.
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const root = path.join(__dirname, "..");
const dataSource = fs.readFileSync(path.join(root,"lesson-data.js"),"utf8");
const appSource = fs.readFileSync(path.join(root,"app.js"),"utf8");

function boot(saved = null) {
  const elements = new Map();
  const selections = new Map();
  const listeners = new Map();
  const storage = new Map();
  if (saved) storage.set("husn-pilot-v1", JSON.stringify(saved));
  function element(id) {
    if (!elements.has(id)) elements.set(id, {
      id, value: "", innerHTML: "", textContent: "", hidden: false, disabled: false,
      events: new Map(), addEventListener(type, cb) {this.events.set(type, cb);},
      pause() {}, focus() {}, setAttribute() {},
      querySelector() {return {style:{}, textContent:"", focus(){}};},
      classList: {add() {}}
    });
    return elements.get(id);
  }
  const document = {
    getElementById: element,
    querySelectorAll() {return [];},
    querySelector(selector) {return selections.get(selector) || null;},
    addEventListener(type, cb) {listeners.set(type,cb);}
  };
  const context = {
    document, location:{hash:"#lesson-01"},
    history:{replaceState(_a,_b, hash){context.location.hash=hash;}},
    localStorage:{getItem:(key)=>storage.get(key)||null,setItem:(key,value)=>storage.set(key,value)},
    scrollTo(){}, addEventListener(){}, requestAnimationFrame(fn){fn();}, console
  };
  context.window=context;
  vm.createContext(context);
  vm.runInContext(dataSource,context);
  // Expose closed-over functions only in the test VM, never in the shipped app.
  const instrumented=appSource.replace(
    /  renderRoute\(\);\s*\}\)\(\);\s*$/,
    `  window.testApi = {
      getProgress: () => JSON.parse(JSON.stringify(progress)),
      getStage: () => stage, getRole: () => role,
      getMax: maxStage, roleLines, normalizeArabic, wordDistance,
      markReviewed, goStage, clearScore, scoreLine, advanceTurn, checkFill, checkQuiz,
      renderRoute, renderRole, setRole: (r) => {role = r; renderRole();}
    };
    renderRoute();
  })();`
  );
  vm.runInContext(instrumented,context);
  return {ctx:context, api:context.testApi, elements, element, selections, storage, listeners};
}

test("three levels, 30 planned units, only first path enabled and only first unit active",()=>{
  const {ctx,api,element}=boot();
  assert.equal(ctx.HUSN.levels.length,3);
  assert.equal(ctx.HUSN.levels.every(x=>x.units.length===10),true);
  assert.equal(ctx.HUSN.levels.filter(x=>x.available).length,1);
  ctx.location.hash="#beginner";api.renderRoute();
  const markup=element("path").innerHTML;
  assert.equal((markup.match(/<button class="unit /g)||[]).length,10);
  assert.equal((markup.match(/" disabled>/g)||[]).length,9);
  ctx.location.hash="#intermediate";api.renderRoute();
  assert.equal(ctx.location.hash,"#home");
});

test("all 11 dialogue lines; no later stage before review; incorrect answer cannot advance",()=>{
  const {ctx,api,element}=boot();
  assert.equal(ctx.HUSN.lesson.dialogue.length,11);
  assert.equal(api.roleLines(0).length,6);
  assert.equal(api.roleLines(1).length,5);
  api.goStage(3);
  assert.equal(api.getStage(),0);
  api.markReviewed();api.goStage(1);
  assert.equal(api.getStage(),1);
  element("speechtext").value="خطأ";
  api.scoreLine();api.advanceTurn();
  assert.deepEqual(Array.from(api.getProgress().turns),[0,0]);
  assert.equal(element("nextturn").hidden,true);
});

test("all role turns, exercises, quiz, progress persistence, and no second lesson",()=>{
  const {ctx,api,element,selections,storage}=boot();
  api.markReviewed();api.goStage(1);
  for (const role of [0,1]) {
    api.setRole(role);
    for (const line of api.roleLines(role)) {
      element("speechtext").value=line.ar;
      api.scoreLine();
      assert.equal(element("nextturn").hidden,false);
      api.advanceTurn();
    }
    if(role===0) assert.equal(api.getMax(),1);
  }
  assert.equal(api.getMax(),2);
  api.goStage(2);
  api.checkFill();
  assert.equal(api.getMax(),2);
  ctx.HUSN.lesson.fill.forEach((q,i)=>{element("fill-"+i).value=q.answers[0];});
  api.checkFill();
  assert.equal(api.getMax(),3);
  api.goStage(3);
  api.checkQuiz();
  assert.equal(api.getMax(),3);
  ctx.HUSN.lesson.quiz.forEach((q,i)=>selections.set(`input[name="quiz-${i}"]:checked`,{value:String(q.answer)}));
  api.checkQuiz();
  assert.equal(api.getMax(),4);
  api.goStage(4);
  assert.match(element("stagecontent").innerHTML,/Unit completed/);
  const persisted=JSON.parse(storage.get("husn-pilot-v1"));
  const reload=boot(persisted);
  assert.equal(reload.api.getStage(),4);
  assert.equal(reload.api.getProgress().quizPassed,true);
  reload.ctx.location.hash="#beginner";
  reload.api.renderRoute();
  assert.equal((reload.element("path").innerHTML.match(/" disabled>/g)||[]).length,9);
});

test("Arabic normalization and score calculation",()=>{
  const {api}=boot();
  assert.equal(api.normalizeArabic("السَّلَامُ عَلَيْكُمْ!"),"السلام عليكم");
  assert.equal(api.normalizeArabic("أَلْمَانِيَا"),"المانيا");
  assert.equal(api.wordDistance(["أنا","أحمد"],["أنا","بلال"]),1);
});

test("corrupt saved progress is sanitized",()=>{
  const {api}=boot({videoReviewed:false,turns:[999,999],fillPassed:true,quizPassed:true});
  assert.equal(api.getMax(),0);
  assert.equal(api.getProgress().quizPassed,false);
});

test("video completion unlocks role-play through both automatic and explicit confirmation paths",()=>{
  const {api,element,listeners}=boot();
  const video=element("lessonvideo");
  video.events.get("loadedmetadata")();
  assert.equal(element("confirm-watch").hidden,true);
  video.events.get("play")();
  assert.equal(element("confirm-watch").hidden,false);
  listeners.get("click")({target:{closest:()=>({disabled:false,dataset:{action:"confirm-watch"}})}});
  assert.equal(api.getProgress().videoReviewed,true);
  assert.equal(element("watch-next").disabled,false);
  assert.equal(element("watch-next-bottom").disabled,false);
  assert.equal(element("confirm-watch").hidden,true);
  listeners.get("click")({target:{closest:()=>({disabled:false,dataset:{action:"next-watch"}})}});
  assert.equal(api.getStage(),1);
  const other=boot();
  other.element("lessonvideo").events.get("ended")();
  assert.equal(other.api.getMax(),1);
});
