'use client';
import {useEffect,useRef,useState} from 'react';
import {lessons} from './lessons';

const bin=(n,b)=>n.toString(2).padStart(b,'0');
const hex=n=>'0x'+(n>>>0).toString(16).toUpperCase().padStart(8,'0');
function Slider({label,value,set,min,max,step=1}) {
  return <label className="slider"><span>{label}<strong>{value}</strong></span><input type="range" {...{min,max,step,value}} onChange={e=>set(+e.target.value)}/></label>;
}
function Buttons({items,value,set}) {
  return <div className="buttons">{items.map((x,i)=><button key={x} aria-pressed={i===value} onClick={()=>set(i)}>{x}</button>)}</div>;
}
function Metrics({items}) {
  return <div className="metrics" aria-live="polite">{items.map(([label,value])=><div key={label}><small>{label}</small><strong>{value}</strong></div>)}</div>;
}

function Lab({id}) {
  const [step,S]=useState(0),[a,A]=useState([2,10,0,0,0,12,0,12,12][id]),[b,B]=useState([1,0,0,6,1,1.5,3.1,1,8][id]),[c,C]=useState(0),[buffer, setBuffer]=useState(0);
  if(id===0) {
    const mode=(0xffffffff & ~(3<<(2*a))) | (b<<(2*a));
    return <><Slider label="GPIOB pin" value={a} set={A} min={0} max={15}/><Buttons items={['Input','Output','Alternate','Analog']} value={b} set={B}/><Buttons items={['ODR low','ODR high']} value={c} set={C}/><div className="bits pin-grid">{Array.from({length:16},(_,i)=>15-i).map(pin=><button key={pin} aria-pressed={pin===a} onClick={()=>A(pin)}><small>PB{pin}</small><code>{bin((mode>>>(pin*2))&3,2)}</code></button>)}</div><Metrics items={[[`MODER bits ${2*a+1}:${2*a}`,bin(b,2)],['MODER word',hex(mode)],['ODR word',hex(c<<a)]]}/><pre>{`GPIOB->MODER = (GPIOB->MODER & ~(3UL << ${a*2})) | (${b}UL << ${a*2});`}</pre></>;
  }
  if(id===1) {
    const cols=Array.from({length:3},(_,i)=>a>=0&&(step===0||step===1+Math.floor(a/3))&&i===a%3?'0':'1').join('');
    return <><Buttons items={['Detect','Row 1','Row 2','Row 3','Row 4']} value={step} set={S}/><div className="keypad">{'123456789*0#'.split('').map((k,i)=><button key={k} aria-pressed={i===a} onClick={()=>A(i===a?-1:i)}>{k}</button>)}</div><Metrics items={[[ 'Row outputs',step===0?'0000':['0111','1011','1101','1110'][step-1]],['Column inputs',cols],['Scan result',cols==='111'?'No low column':step===0?'Press detected':`Key ${'123456789*0#'[a]}`]]}/></>;
  }
  if(id===2) {
    return <><Buttons items={['Thread uses MSP','Thread uses PSP']} value={b} set={B}/><Buttons items={['Run thread','Enter exception','Execute ISR','Return']} value={step} set={S}/><Metrics items={[[ 'Active stack',step===1||step===2?'MSP':b?'PSP':'MSP'],['Live R3',step===2?'4':'3'],['Live LR',step===1||step===2?b?'0xFFFFFFFD':'0xFFFFFFF9':'0x08001000']]}/><div className="bits">{['R0','R1','R2','R3','R12','LR','PC','xPSR'].map((r,i)=><div key={r}><small>{r}</small><code>{step===1||step===2?[0,1,2,3,12,'saved','saved','saved'][i]:'—'}</code></div>)}</div><p>{['Thread executes with R3 = 3.',`Hardware pushes the eight-word frame onto ${b?'PSP':'MSP'} and vectors to the ISR.`,'This ISR temporarily increments R3. The frame still contains 3.','Exception return restores R3 and resumes at the saved PC.'][step]}</p></>;
  }
  if(id===3) {
    return <><Buttons items={['No mask','PRIMASK','FAULTMASK','BASEPRI']} value={step} set={S}/><Slider label="IRQ A priority" value={a} set={A} min={0} max={15}/><Slider label="IRQ B priority" value={c} set={C} min={0} max={15}/>{step===3&&<Slider label="BASEPRI logical threshold" value={b} set={B} min={0} max={15}/>}<Metrics items={[[ 'Higher urgency',a===c?'Tie':a<c?'IRQ A':'IRQ B'],...[[ 'IRQ A',a],['IRQ B',c]].map(([l,p])=>[l,step===1||step===2||(step===3&&b>0&&p>=b)?'Masked':'Eligible']),['HardFault',step===2?'Masked':'Eligible'],['NMI','Eligible']]}/></>;
  }
  if(id===4) {
    const count=4, index=step%count;
    const last=step===0?'—':(step-1)%count;
    return <><Buttons items={['Normal','Circular']} value={a} set={v=>{A(v);S(0);}}/><Buttons items={['Fixed memory address','Increment memory']} value={b} set={v=>{B(v);S(0);}}/><div className="buttons"><button disabled={!a&&step===count} onClick={()=>S(step+1)}>Issue peripheral request →</button><button onClick={()=>S(0)}>Reset transfer</button></div><Metrics items={[[ 'CNDTR',a?count-index:count-step],['Last destination',last==='—'?last:`buffer[${b?last:0}]`],['Latest event',!step?'Ready':index===0?'TCIF':index===2?'HTIF':'Item copied']]}/><div className="bits">{Array.from({length:4},(_,i)=>{const written=b?(step>i?step-1-((step-1-i)%count):null):i===0&&step?step-1:null;return <div key={i}><small>buffer[{i}]</small><code>{written===null?'—':hex(65+written).slice(-2)}</code></div>})}</div><p>Each request supplies the next byte starting at 0x41. The peripheral register address stays fixed. Circular mode reloads CNDTR after TCIF.</p></>;
  }
  if(id===5) {
    const delta=3/2**a, code=Math.min(2**a-1,Math.round(b/delta));
    return <><Slider label="Resolution (bits)" value={a} set={A} min={3} max={12}/><Slider label="Input voltage (V)" value={b} set={B} min={0} max={3} step={0.01}/><Metrics items={[[ 'Levels',2**a],['LSB',`${(delta*1000).toFixed(4)} mV`],['Half LSB',`±${(delta*500).toFixed(4)} mV`],['Rounded code',code],['Binary',bin(code,a)]]}/><p>Ideal round-to-nearest model with code saturation. Half-LSB applies away from the saturated endpoints.</p></>;
  }
  if(id===6) {
    const bits=a+3, delta=5/2**bits;
    let code=0;
    const trials=Array.from({length:bits},(_,i)=>{
      const trial=code+2**(bits-i-1), voltage=trial*delta, keep=voltage<=b;
      if(keep) code=trial;
      return {trial,voltage,keep,code};
    });
    return <><Buttons items={['3-bit','4-bit','5-bit']} value={a} set={v=>{A(v);S(0);C(0);}}/><Slider label="Input voltage (V)" value={b} set={v=>{B(v);S(0);C(0);}} min={0} max={5} step={0.01}/>{step<bits&&<><p>Trial <code>{bin(trials[step].trial,bits)}</code> gives {trials[step].voltage} V. Keep this bit?</p><Buttons items={['Clear bit','Keep bit']} value={-1} set={v=>{C(v===Number(trials[step].keep)?1:2);if(v===Number(trials[step].keep))S(step+1);}}/></>}<p aria-live="polite">{['','Correct. Decision recorded.','Compare the trial voltage with the input and try again.'][c]}</p><Metrics items={[[ 'Step',`${step} / ${bits}`],['Current code',bin(step?trials[step-1].code:0,bits)],['LSB',`${delta} V`]]}/>{step===bits&&<p>Final approximation {code*delta} V · absolute error {Math.abs(b-code*delta).toFixed(5)} V</p>}<button onClick={()=>{S(0);C(0);}}>Restart trials</button></>;
  }
  if(id===7) {
    const input=2.73+c/100, code=Math.min(255,Math.round(input*256/5)), output=code*5/256;
    return <><Buttons items={['Signal chain','Load & buffer']} value={step} set={S}/>{step===0?<><Slider label="Sampling rate (kHz)" value={a} set={A} min={4} max={32}/><Slider label="ADC input (V)" value={Number(input.toFixed(2))} set={v=>C(Math.round((v-2.73)*100))} min={0} max={5} step={0.01}/><Metrics items={[[ 'Nyquist rate','16 kHz'],['Sampling',a<16?'Undersampled':a===16?'At boundary':'Above Nyquist'],['ADC input',input.toFixed(2)+' V'],['ADC code',code+' / '+bin(code,8)],['DAC output',output.toFixed(6)+' V'],['Signed error',((input-output)*1000).toFixed(3)+' mV']]}/></>:<><Slider label="Load resistance (kΩ)" value={b} set={B} min={0.1} max={10} step={0.1}/><Buttons items={['Direct output','Ideal buffer']} value={buffer} set={setBuffer}/><Metrics items={[[ 'Ideal DAC','3.30 V'],['Source resistance','1 kΩ'],['Loaded output',(buffer?3.3:3.3*b/(1+b)).toFixed(3)+' V']]}/></>}</>;
  }
  const folded=b-Math.round(b/a)*a;
  const span=0.004;
  const y=(frequency,t)=>82-57*Math.sin(2*Math.PI*frequency*1000*t);
  const curve=f=>Array.from({length:601},(_,i)=>`${i},${y(f,i/600*span)}`).join(' ');
  return <><Slider label="Signal tone (kHz)" value={b} set={B} min={1} max={16}/><Slider label="Sampling frequency (kHz)" value={a} set={A} min={4} max={40}/><svg className="plot" viewBox="0 0 600 164" role="img" aria-label="Original sine, its folded alias and matching sample points over four milliseconds"><path d="M0 82H600" stroke="#bac9c5"/><polyline points={curve(b)} fill="none" stroke="#78928a" strokeWidth="2"/><polyline points={curve(folded)} fill="none" stroke="#e88956" strokeWidth="2" strokeDasharray="5 4"/>{Array.from({length:Math.floor(a*4)+1},(_,i)=><circle key={i} cx={i/(a*4)*600} cy={y(b,i/(a*1000))} r="3" fill="#09654e"/>)}</svg><p className="legend">Solid · original tone   /   Dashed · folded tone   /   Dots · samples (0–4 ms)</p><Metrics items={[[ 'Nyquist rate',`${2*b} kHz`],['Sampled tone',`${Math.abs(folded)} kHz`],['Condition',a<2*b?'Aliasing':a===2*b?'At boundary':'Above Nyquist']]}/></>;
}

const views = ['Simulator', 'Study notes', 'Quick check'];

function LessonList({selected, completed, onSelect}) {
  return (
    <nav className="lesson-list" aria-label="Syllabus">
      {lessons.map(([source, topic], index) => (
        <button key={topic} aria-current={index === selected ? 'step' : undefined} onClick={() => onSelect(index)}>
          <span><small>{source}</small>{topic}</span>
          {completed.includes(index) && <span className="completion" aria-label="Completed">✓</span>}
        </button>
      ))}
    </nav>
  );
}

export default function Page() {
  const [id, setId] = useState(0);
  const [view, setView] = useState(0);
  const [completed, setCompleted] = useState([]);
  const [progressLoaded, setProgressLoaded] = useState(false);
  const [answer, setAnswer] = useState(-1);
  const [slide, setSlide] = useState(1);
  const syllabus = useRef(null);
  const titleRef = useRef(null);
  const viewBar = useRef(null);

  useEffect(() => {
    try {
      const saved = JSON.parse(localStorage.getItem('cse331-completed') || '[]');
      if (Array.isArray(saved)) {
        setCompleted([...new Set(saved.filter(index => Number.isInteger(index) && index >= 0 && index < lessons.length))]);
      }
    } catch {}
    setProgressLoaded(true);
  }, []);

  useEffect(() => {
    if (!progressLoaded) return;
    try {
      localStorage.setItem('cse331-completed', JSON.stringify(completed));
    } catch {}
  }, [completed, progressLoaded]);

  function selectLesson(index) {
    syllabus.current.close();
    if (index !== id) {
      setId(index);
      setView(0);
      setAnswer(-1);
      setSlide(1);
    }
    requestAnimationFrame(() => {
      titleRef.current.focus({preventScroll: true});
      window.scrollTo(0, 0);
    });
  }

  function selectView(index) {
    setView(index);
    if (viewBar.current.getBoundingClientRect().top < 1) {
      viewBar.current.scrollIntoView({block: 'start'});
    }
  }

  const [source, title, description, notes, quiz] = lessons[id];
  const slideNumbers = id === 4 ? Array.from({length: 19}, (_, i) => i + 1) :
    id === 5 ? [6] : id === 6 ? [12, 13] : id === 7 ? [21, 22, 23] : [];
  const slideNumber = slideNumbers[slide - 1];
  const slidePath = slideNumber ? '/slides/' + (id === 4 ? 'dma-' : 'adc-') + slideNumber + '.png' : null;
  const listProps = {selected: id, completed, onSelect: selectLesson};
  const progress = completed.length + '/' + lessons.length;

  return (
    <div className="shell">
      <aside className="sidebar">
        <div className="brand"><span aria-hidden="true">∿</span>Signal Lab</div>
        <div className="progress">
          <span>Final revision</span><strong>{progress}</strong>
          <progress aria-label="Lessons completed" value={completed.length} max={lessons.length}/>
        </div>
        <LessonList {...listProps}/>
      </aside>

      <div className="mobile-bar">
        <div className="brand"><span aria-hidden="true">∿</span>Signal Lab</div>
        <button type="button" aria-haspopup="dialog" onClick={() => syllabus.current.showModal()}>
          Syllabus <span className="mobile-progress">{progress}</span>
        </button>
      </div>
      <dialog ref={syllabus} className="syllabus-dialog" aria-labelledby="syllabus-title">
        <div className="dialog-head">
          <div><h2 id="syllabus-title">Syllabus</h2><p>{progress} lessons completed</p></div>
          <button type="button" autoFocus onClick={() => syllabus.current.close()}>Close</button>
        </div>
        <LessonList {...listProps}/>
      </dialog>

      <main>
        <header className="lesson-heading">
          <p className="eyebrow">{source}</p>
          <h1 ref={titleRef} tabIndex={-1}>{title}</h1>
          <p>{description}</p>
        </header>
        <div className="tabs" ref={viewBar} role="group" aria-label="Lesson view">
          <Buttons items={views} value={view} set={selectView}/>
        </div>

        <section className={'panel' + (view === 2 ? ' quiz' : '')} aria-label={views[view]}>
          <div hidden={view !== 0}><Lab key={id} id={id}/></div>

          {view === 1 && <>
            {notes.map(([heading, body]) => (
              <article key={heading}><h2>{heading}</h2><p>{body}</p></article>
            ))}
            {slidePath && (
              <details key={id}>
                <summary>Lecture slide</summary>
                {slideNumbers.length > 1 && (
                  <label>Slide <select value={slide} onChange={event => setSlide(Number(event.target.value))}>
                    {slideNumbers.map((number, i) => <option key={number} value={i + 1}>{number}</option>)}
                  </select></label>
                )}
                <a href={slidePath} target="_blank" rel="noreferrer">Open full-size slide</a>
                <img src={slidePath} loading="lazy" alt={source + ', slide ' + slideNumber}/>
              </details>
            )}
          </>}

          {view === 2 && <>
            <h2>{quiz[0]}</h2>
            <Buttons items={quiz[1]} value={answer} set={index => {
              setAnswer(index);
              if (index === quiz[2]) setCompleted(old => old.includes(id) ? old : [...old, id]);
            }}/>
            {answer !== -1 && (
              <p role="status" className={answer === quiz[2] ? 'feedback correct' : 'feedback'}>
                {answer === quiz[2] ? 'Correct. ' + quiz[3] : 'Try again, or review the study notes.'}
              </p>
            )}
          </>}
        </section>
        <footer>
          <button disabled={id === 0} onClick={() => selectLesson(id - 1)}>Previous</button>
          <button className="primary" onClick={() => {
            if (view !== 2) {
              setView(2);
              viewBar.current.scrollIntoView({block: 'start'});
            } else if (id < lessons.length - 1) {
              selectLesson(id + 1);
            } else {
              setView(0);
              window.scrollTo(0, 0);
            }
          }}>{view !== 2 ? 'Quick check' : id < lessons.length - 1 ? 'Next lesson' : 'Back to simulator'}</button>
        </footer>
      </main>
    </div>
  );
}
