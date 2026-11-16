import math, numpy as np
from fk import fk, merge, neutral, BASES, R
L1, L2 = 0.43, 0.42
def hip_world(root, side):
    sd = 1 if side == "l" else -1
    Rr = R([root.get("rx",0), root.get("ry",0), root.get("rz",0)])
    return np.array([root.get("x",0), root["y"], root.get("z",0)]) + Rr @ np.array([0.092*sd, -0.035, 0])
def leg_ik(root, side, ankle_yz, flat=True):
    """Sagittal 2-bone IK: returns (hip_x, knee_x, ankle_x) so the ankle joint lands at (y,z)."""
    H = hip_world(root, side); vz, vy = ankle_yz[1]-H[2], ankle_yz[0]-H[1]
    d = min(L1+L2-1e-4, math.hypot(vz, vy))
    phv = math.degrees(math.atan2(-vz, -vy))
    a = math.degrees(math.acos((L1*L1 + d*d - L2*L2)/(2*L1*d)))
    ti = math.degrees(math.acos((L1*L1 + L2*L2 - d*d)/(2*L1*L2)))
    k = 180 - ti; pt = phv - a; ps = pt + k
    rx = root.get("rx", 0)
    return round(pt - rx, 1), round(k, 1), round(-ps if flat else 0, 1)
