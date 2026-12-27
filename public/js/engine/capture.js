// Downsample microphone input on the audio thread. The output stays silent.
class VoiceCapture extends AudioWorkletProcessor {
  phase=0;
  sum=0;
  count=0;
  index=0;
  frame=new Int16Array(640);
  peak=0;
  tail=0;
  process(inputs) {
    const channel=inputs[0][0];
    if(!channel) return true;
    for(let i=0;i<channel.length;i++) {
      this.sum+=channel[i];
      this.count++;
      this.phase+=16000;
      if(this.phase<sampleRate) continue;
      this.phase-=sampleRate;
      const sample=Math.max(-1,Math.min(1,this.sum/this.count));
      this.sum=this.count=0;
      this.peak=Math.max(this.peak,Math.abs(sample));
      this.frame[this.index++]=sample*32767;
      if(this.index===640) {
        if(this.peak>.0015) this.tail=10;
        if(this.tail>0) {
          this.tail--;
          this.port.postMessage(this.frame.buffer);
        }
        this.peak=this.index=0;
      }
    }
    return true;
  }
}
registerProcessor('ptw-voice',VoiceCapture);
