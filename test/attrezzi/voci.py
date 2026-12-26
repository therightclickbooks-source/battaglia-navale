# Registra le frasi della telecronaca con una voce di riferimento e le impacchetta. La voce appartiene a chi l'ha registrata: serve il suo consenso.
# 1) node elenco.mjs > elenco.json   2) python voci.py registra elenco.json MODELLO base.wav base.txt CARTELLA [parte/parti] [presa]
# 3) python voci.py controlla elenco.json CARTELLA [parte/parti]   4) python voci.py impacca elenco.json CARTELLA USCITA
# Modello: Qwen/Qwen3-TTS-12Hz-1.7B-Base (Apache 2.0). Servono qwen-tts, faster-whisper, soundfile, ffmpeg.
import sys, json, os, io, re, time, difflib, subprocess, warnings; import numpy as np, soundfile as sf
warnings.filterwarnings('ignore'); cosa, EL = sys.argv[1:3]; L = json.load(open(EL)); SR = 24000
def registra(MOD, wav, txt, OUT, parte='1/1', presa='0'):
    import torch; from qwen_tts import Qwen3TTSModel
    i, n = map(int, parte.split('/')); torch.set_num_threads(max(1, os.cpu_count() // n)); os.makedirs(OUT, exist_ok=True)
    m = Qwen3TTSModel.from_pretrained(MOD, device_map='cpu', dtype=torch.bfloat16, attn_implementation='sdpa'); p = m.create_voice_clone_prompt(ref_audio=wav, ref_text=open(txt).read())
    V = voti(OUT); D = [q for q in sorted(L, key=lambda q: len(q[1])) if (presa == '0' or max(V.get(f, [0])[0] for f in prese(OUT, q[0])) < .98) and not os.path.exists(f'{OUT}/{q[0]}~{presa}.wav')][i - 1::n]
    for k in range(0, len(D), 6): # frasi di lunghezza simile insieme: si aspetta meno
        B = D[k:k + 6]; torch.manual_seed(100 + k + 1000 * int(presa)); t = time.time()
        w, s = m.generate_voice_clone(text=[q[2] for q in B], language=['Italian'] * len(B), voice_clone_prompt=p * len(B), max_new_tokens=110)
        for q, x in zip(B, w): sf.write(f'{OUT}/{q[0]}~{presa}.wav', x, s)
        print(k + len(B), '/', len(D), round(sum(map(len, w)) / s, 1), 's in', round(time.time() - t), flush=True)
def norm(s): return re.sub(r'[^a-zà-ù0-9 ]', '', s.lower().replace("'", ' ')).split()
def taglia(x, coda=6):
    w = 240; e = np.sqrt((x[:len(x) // w * w].reshape(-1, w) ** 2).mean(1)); k = np.where(e > max(.005, e.max() * .02))[0]
    return x[max(0, (k[0] - 3) * w):min(len(x), (k[-1] + 1 + coda) * w)] if len(k) else x
def prese(OUT, k): return sorted(f for f in os.listdir(OUT) if f.startswith(k + '~') and f.endswith('.wav'))
def voti(OUT): return {k: v for f in os.listdir(OUT) if f.startswith('voti-') for k, v in json.load(open(f'{OUT}/{f}')).items()} # le prese dopo la prima rifanno solo le frasi venute male
def controlla(OUT, parte='1/1'):
    from faster_whisper import WhisperModel; i, n = map(int, parte.split('/')); m = WhisperModel('small', device='cpu', compute_type='int8', cpu_threads=max(1, os.cpu_count() // n), download_root=os.environ.get('WHISPER')); V = {}
    import librosa
    vecchi = voti(OUT); D = [(k, t, f) for k, t, _ in L for f in prese(OUT, k)]; D = [q for q in D if q[2] not in vecchi][i - 1::n]; V = {f: v for f, v in vecchi.items()} if i == 1 else {}
    for k, t, f in D:
            x = taglia(sf.read(f'{OUT}/{f}', dtype='float32')[0]); y = librosa.resample(np.concatenate([np.zeros(9000, np.float32), x, np.zeros(12000, np.float32)]), orig_sr=SR, target_sr=16000)
            s, _i = m.transcribe(y, language='it', beam_size=1, condition_on_previous_text=False); o = ' '.join(q.text.strip() for q in s); d = len(x) / SR
            r = difflib.SequenceMatcher(None, ' '.join(norm(t)), ' '.join(norm(o))).ratio(); ritmo = len(t) / d
            V[f] = [round(r, 2), round(d, 2), round(ritmo, 1), o]
            if r < .9 or not 7 < ritmo < 24: print(f'{r:.2f} {d:.1f}s {ritmo:.0f} l/s {f}: {t}  ->  {o}', flush=True)
    json.dump(V, open(f'{OUT}/voti-{i}.json', 'w'), ensure_ascii=False, indent=0)
def impacca(OUT, DOVE):
    V = voti(OUT); I = {}; D = io.BytesIO()
    for k, t, _ in L:
        P = prese(OUT, k); scelta = max(P, key=lambda f: (7 < V[f][2] < 24, V[f][0])); x = taglia(sf.read(f'{OUT}/{scelta}', dtype='float32')[0]); a = np.abs(x)
        x = x * .125 / np.sqrt((x[a > .02] ** 2).mean()); x = np.where(np.abs(x) > .7, np.sign(x) * (.7 + .25 * np.tanh((np.abs(x) - .7) / .25)), x); n = 120; x[:n] *= np.linspace(0, 1, n); x[-n:] *= np.linspace(1, 0, n)
        b = subprocess.run(['ffmpeg', '-v', 'error', '-f', 'f32le', '-ac', '1', '-ar', str(SR), '-i', '-', '-b:a', '40k', '-write_xing', '0', '-id3v2_version', '0', '-reservoir', '0', '-f', 'mp3', '-'], input=x.astype(np.float32).tobytes(), capture_output=True).stdout
        I[k] = [D.tell(), len(b), round(len(x) / SR, 2), t]; D.write(b)
    os.makedirs(DOVE, exist_ok=True); open(f'{DOVE}/voci.mp3', 'wb').write(D.getvalue()); json.dump(I, open(f'{DOVE}/voci.json', 'w'), ensure_ascii=False, separators=(',', ':')); print(len(I), 'frasi', len(D.getvalue()) // 1024, 'KB', round(sum(e[2] for e in I.values())), 's')
globals()[cosa](*sys.argv[3:])
