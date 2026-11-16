def arms(sh, el): return {"lShoulder": sh, "rShoulder": [sh[0], -sh[1], -sh[2]], "lElbow": el, "rElbow": [el[0], -el[1], -el[2]]}
def hips(h, k): return {"lHip": h, "rHip": [h[0], -h[1], -h[2]], "lKnee": [k,0,0], "rKnee": [k,0,0]}
def ank(a): return {"lAnkle": [a,0,0], "rAnkle": [a,0,0]}
def J(*ds):
    out = {}
    for d in ds: out.update(d)
    return out
