// The audio context is created only after an explicit start gesture.
export function engine(){
  let ctx,master,motor,filter,hiss;
  let muted=false,active=false,music=false;
  let beat=0,timer;
  function pulse(){
    if(muted)return;
    const t=ctx.currentTime;
    const bass=ctx.createOscillator(),envelope=ctx.createGain();
    bass.type=beat%2?'triangle':'sine';
    bass.frequency.setValueAtTime([55,110,82,165,49,98,73,147][beat%8],t);
    envelope.gain.setValueAtTime(0,t);envelope.gain.linearRampToValueAtTime(.075,t+.014);
    envelope.gain.exponentialRampToValueAtTime(.0001,t+.36);
    bass.connect(envelope).connect(ctx.destination);
    bass.start(t);bass.stop(t+.4);
    if(beat++%2===0){
      const kick=ctx.createOscillator(),gain=ctx.createGain();
      kick.frequency.setValueAtTime(155,t);kick.frequency.exponentialRampToValueAtTime(39,t+.12);
      gain.gain.setValueAtTime(.11,t);gain.gain.exponentialRampToValueAtTime(.001,t+.18);
      kick.connect(gain).connect(ctx.destination);kick.start(t);kick.stop(t+.2);
    }
  }
  function volume(){
    if(ctx)master.gain.setTargetAtTime(active&&!muted?.15:0,ctx.currentTime,.03);
  }
  return {
    init(){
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
      ctx.resume();
    },
    music(){
      this.init();music=!music;clearInterval(timer);
      if(music){pulse();timer=setInterval(pulse,246)}
      return music;
    },
    start(){
      this.init();active=true;volume();
    },
    stop(){active=false;volume()},
    mute(){muted=!muted;volume();return muted},
    update(d){
      const t=ctx.currentTime;
      motor.frequency.setTargetAtTime((d.rpm/35+20)*d.model.pitch,t,.04);
      filter.frequency.setTargetAtTime(160+d.rpm*.11,t,.04);
      hiss.gain.setTargetAtTime(d.drifting?Math.abs(d.slip)*2:0,t,.05);
    }
  };
}
