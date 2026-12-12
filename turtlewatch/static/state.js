export function createStore() {
  let state = Object.freeze({settings:null, status:null});
  const listeners = new Set();
  return {get:()=>state, set(patch){state=Object.freeze({...state,...patch}); for(const fn of listeners)fn(state);}, subscribe(fn){listeners.add(fn);return ()=>listeners.delete(fn);}};
}
