// Route choice depends on connected floor samples and friendly patrols only.
// An unseen opponent's position never enters a patrol route.
export function createPatrol({C,W,G,rand,pick,pursue,faceToward,nearest,hasLOS,obscured}){
  const ai=C.ai;
  function destination(unit,peers){
    let best,score=-Infinity;
    for(let i=0;i<28;i++){
      const waypoint=pick(W.patrolPoints);
      const dist=unit.pos.distanceTo(waypoint);
      if(dist<4)continue;
      const interest=waypoint.y>1?3:0;
      let value=rand(0,18)-Math.abs(dist-25)*.42+interest;
      if(unit.previous?.distanceToSquared(waypoint)<64)value-=24;
      const angle=Math.atan2(waypoint.x-unit.pos.x,waypoint.z-unit.pos.z);
      for(const peer of peers){
        if(peer===unit||peer.dead||!peer.waypoint)continue;
        if(peer.waypoint.distanceToSquared(waypoint)<100)value-=17;
        if(unit.pos.distanceToSquared(peer.pos)<64){
          const heading=Math.atan2(peer.waypoint.x-peer.pos.x,peer.waypoint.z-peer.pos.z);
          value-=Math.cos(heading-angle)*9;
        }
      }
      if(value>score){score=value;best=waypoint;}
    }
    return nearest(best||pick(W.patrolPoints));
  }
  function reset(unit){
    unit.state="patrol";unit.alerted=false;unit.see=false;
    unit.opponent=null;unit.coverSpot=null;unit.burstLeft=0;unit.burst=0;
    unit.guardUntil=0;unit.waypoint=null;unit.path=null;unit.routeT=0;unit.stuckT=0;
    unit.lastKnown.copy(unit.pos);
  }
  function roam(unit,peers,speed,dt){
    if(unit.guardUntil>G.time){
      unit.speedCur=0;
      faceToward(unit,unit.guardYaw+.42*Math.sin((unit.guardUntil-G.time)*3.6),dt,1.5);
      return;
    }
    // A narrow doorway can be occupied by another guard. Avoid grinding
    // indefinitely against them or constantly retrying the same corner.
    if(unit.progressGoal!==unit.waypoint)unit.progressAt=0;
    if(!unit.waypoint||unit.waypoint.distanceToSquared(unit.pos)<.49||
       (unit.progressAt&&G.time>=unit.progressAt&&unit.anchor.distanceToSquared(unit.pos)<.45)){
      const arrived=unit.waypoint&&unit.waypoint.distanceToSquared(unit.pos)<.49;
      unit.previous=unit.waypoint;
      unit.waypoint=destination(unit,peers);
      unit.path=null;unit.routeT=0;unit.progressAt=0;
      if(arrived&&Math.abs(unit.pos.y-unit.previous.y)<.1){
        unit.guardUntil=G.time+rand(.85,1.65);
        unit.guardYaw=unit.yaw;
        return;
      }
    }
    if(!unit.progressAt||G.time>=unit.progressAt){
      unit.anchor??=unit.pos.clone();
      unit.anchor.copy(unit.pos);unit.progressGoal=unit.waypoint;unit.progressAt=G.time+2.2;
    }
    unit.lastKnown.copy(unit.waypoint);
    const yaw=pursue(unit,unit.waypoint,speed,dt);
    faceToward(unit,yaw+.32*Math.sin(G.time*1.67+unit.phase*.05),dt,3.9);
  }
  function visible(unit,eye,point,range){
    const d=eye.distanceTo(point);
    if(d>range)return false;
    const angle=Math.atan2(point.x-eye.x,point.z-eye.z);
    if(Math.cos(angle-unit.yaw)<Math.cos(ai.visionAngle))return false;
    return !obscured(eye,point)&&hasLOS(eye,point);
  }
  return {roam,visible,reset};
}
