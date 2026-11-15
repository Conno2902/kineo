import numpy as np, scipy.io.wavfile as w, matplotlib, sys
matplotlib.use("Agg")
import matplotlib.pyplot as plt
names = sys.argv[1:]
fig, axs = plt.subplots(len(names), 2, figsize=(16, 3.2*len(names)), gridspec_kw={"width_ratios":[4,1]})
axs = np.atleast_2d(axs)
for k, f in enumerate(names):
    sr, x = w.read(f"{f}.wav"); x = x.astype(np.float32)/32768
    m = x.mean(axis=1) if x.ndim == 2 else x
    ax = axs[k,0]
    ax.specgram(m, NFFT=1024, Fs=sr, noverlap=896, cmap="magma", vmin=-125, vmax=-25)
    ax.set_ylim(0, 12000); ax.set_title(f)
    # average spectrum
    from scipy.signal import welch
    fr, p = welch(m, sr, nperseg=8192)
    axs[k,1].semilogx(fr[1:], 10*np.log10(p[1:]+1e-20)); axs[k,1].set_xlim(30, 20000); axs[k,1].set_ylim(-140,-40); axs[k,1].grid(True, which="both", alpha=.3)
plt.tight_layout(); plt.savefig("spec.png", dpi=62)
