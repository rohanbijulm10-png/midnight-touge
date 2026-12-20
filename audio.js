// The audio context is created only after an explicit start gesture.
export function engine(){
  let ctx,master,motor,filter,hiss;
  let muted=false,active=false;
  function volume(){
    if(ctx)master.gain.setTargetAtTime(active&&!muted?.15:0,ctx.currentTime,.03);
  }
  return {
    start(){
      if(!ctx){
        ctx=new AudioContext();
        master=ctx.createGain();master.gain.value=0;master.connect(ctx.destination);
        motor=ctx.createOscillator();motor.type='sawtooth';
        filter=ctx.createBiquadFilter();filter.type='lowpass';
        motor.connect(filter).connect(master);motor.start();
        const noise=ctx.createBufferSource(),buffer=ctx.createBuffer(1,ctx.sampleRate,ctx.sampleRate);
        const data=buffer.getChannelData(0);
        for(let i=0;i<data.length;i++)data[i]=2*Math.random()-1;
        noise.buffer=buffer;noise.loop=true;
        const band=ctx.createBiquadFilter();
        band.type='bandpass';band.frequency.value=1720;band.Q.value=4;
        hiss=ctx.createGain();hiss.gain.value=0;
        noise.connect(band).connect(hiss).connect(master);noise.start();
      }
      ctx.resume();active=true;volume();
    },
    stop(){active=false;volume()},
    mute(){muted=!muted;volume();return muted},
    update(d){
      const t=ctx.currentTime;
      motor.frequency.setTargetAtTime(d.rpm/35+20,t,.04);
      filter.frequency.setTargetAtTime(160+d.rpm*.11,t,.04);
      hiss.gain.setTargetAtTime(d.drifting?Math.abs(d.slip)*2:0,t,.05);
    }
  };
}
