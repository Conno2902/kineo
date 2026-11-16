from clipdefs import *
SUP = {"y": 0.11, "rx": -90}
ARMS_SIDE = arms([4,0,10],[-8,0,0])
CROSSED = arms([-60,0,-25],[-95,0,0])
T_ARMS = arms([0,0,85],[0,0,0])
HIGH = {"root": {"y": 0.45, "rx": 69, "z": 0.0}, "j": J(arms([-69,0,6],[0,0,0]), hips([0,0,3],0), ank(40))}
FARM = {"root": {"y": 0.28, "rx": 82, "z": 0.0}, "j": J(arms([-82,0,6],[-90,0,0]), hips([0,0,3],0), ank(30))}
C = {}
C["GX-10"] = dict(base="floor", view="side", dur=[0.9,0.5,0.9,0.4], peak=1, props=["mat"], keys=[
  {"root": SUP, "j": J(hips([-44,0,4],96), ank(37), CROSSED, {"neck":[6,0,0]})},
  {"root": SUP, "j": J(hips([-44,0,4],96), ank(37), CROSSED, {"spine":[22,0,0],"chest":[14,0,0],"neck":[18,0,0]})}], rep=[0,1,1,0])
C["GX-11"] = dict(base="floor", view="side", dur=[1.1,0.3,1.2,0.3], peak=1, props=["mat"], keys=[
  {"root": SUP, "j": J(hips([-12,0,3],0), ank(25), ARMS_SIDE)},
  {"root": SUP, "j": J(hips([-88,0,3],0), ank(25), ARMS_SIDE)}], rep=[0,1,1,0])
C["GX-12"] = dict(base="floor", view="side", dur=0.45, peak=0, props=["mat"], keys=[
  {"root": SUP, "j": J(ARMS_SIDE, ank(30), {"spine":[10,0,0],"chest":[6,0,0],"neck":[12,0,0],"lHip":[-35,0,3],"rHip":[-14,0,-3]})},
  {"root": SUP, "j": J(ARMS_SIDE, ank(30), {"spine":[10,0,0],"chest":[6,0,0],"neck":[12,0,0],"lHip":[-14,0,3],"rHip":[-35,0,-3]})}], rep=[0,1])
C["GX-13"] = dict(base="floor", view="side", dur=[0.9,0.4,1.0,0.4], peak=1, props=["mat"], keys=[
  {"root": SUP, "j": J(hips([-90,0,4],95), ank(20), ARMS_SIDE)},
  {"root": {"y": 0.15, "rx": -112}, "j": J(hips([-112,0,4],105), ank(20), ARMS_SIDE, {"spine":[20,0,0]})}], rep=[0,1,1,0])
C["GX-14"] = dict(base="floor", view="three", dur=[1.0,0.4,1.0,0.3], peak=1, mirror=True, props=["mat"], keys=[
  {"root": SUP, "j": J(arms([-90,0,4],[0,0,0]), hips([-90,0,4],90), ank(10))},
  {"root": SUP, "j": J(arms([-90,0,4],[0,0,0]), hips([-90,0,4],90), ank(10), {"rShoulder":[-172,0,-4], "lHip":[-18,0,4], "lKnee":[4,0,0]})}], rep=[0,1,1,0])
C["GX-15"] = dict(base="floor", view="side", dur=[0.8,0.3,0.8,0.3], peak=1, props=["mat"], keys=[
  {"root": SUP, "j": J(hips([-88,0,4],0), ank(10), arms([-90,0,6],[0,0,0]), {"neck":[6,0,0]})},
  {"root": SUP, "j": J(hips([-88,0,4],0), ank(10), arms([-72,0,6],[0,0,0]), {"spine":[24,0,0],"chest":[14,0,0],"neck":[18,0,0]})}], rep=[0,1,1,0])
C["GX-16"] = dict(base="floor", view="side", dur=[0.8,0.3,0.8,0.4], peak=1, props=["mat"], keys=[
  {"root": SUP, "j": J(hips([-22,0,3],0), ank(30), arms([-168,0,6],[0,0,0]), {"spine":[12,0,0],"chest":[8,0,0],"neck":[12,0,0]})},
  {"root": SUP, "j": J(hips([-55,0,3],0), ank(30), arms([-110,0,6],[0,0,0]), {"spine":[32,0,0],"chest":[20,0,0],"neck":[10,0,0]})}], rep=[0,1,1,0])
VS = {"y": 0.13, "rx": -38}
C["GX-17"] = dict(base="floor", view="three", dur=0.7, peak=0, props=["mat"], keys=[
  {"root": VS, "j": J(hips([-92,0,8],62), ank(10), arms([-55,0,-20],[-70,0,0]), {"spine":[6,28,0],"chest":[4,16,0],"neck":[0,8,0]})},
  {"root": VS, "j": J(hips([-92,0,8],62), ank(10), arms([-55,0,-20],[-70,0,0]), {"spine":[6,-28,0],"chest":[4,-16,0],"neck":[0,-8,0]})}], rep=[0,1])
C["GX-18"] = dict(base="floor", view="side", dur=[0.7,0.7], peak=1, props=["mat"], keys=[
  {"root": {"y": 0.13, "rx": -40}, "j": J(hips([-60,0,4],0), ank(25), arms([80,0,15],[0,0,0]))},
  {"root": {"y": 0.13, "rx": -34}, "j": J(hips([-106,0,4],115), ank(25), arms([74,0,15],[0,0,0]))}], rep=[0,1])
C["GX-19"] = dict(base="floor", view="side", dur=1.2, peak=1, props=["mat"], keys=[FARM,
  {"root": {"y": 0.29, "rx": 81, "z": -0.07}, "j": J(arms([-93,0,6],[-80,0,0]), hips([0,0,3],0), ank(38))}], rep=[0,1])
C["GX-20"] = dict(base="floor", view="three", dur=[0.8,0.5,0.8,0.3], peak=1, mirror=True, props=["mat"], keys=[FARM,
  {"root": {"y": 0.28, "rx": 82, "rz": -4}, "j": J(arms([-82,0,6],[-90,0,0]), hips([0,0,3],0), ank(30), {"rShoulder":[-172,0,-6],"rElbow":[0,0,0]})}], rep=[0,1,1,0])
C["GX-21"] = dict(base="floor", view="side", dur=[0.7,0.3,0.7,0.3], peak=1, props=["mat"], keys=[HIGH,
  {"root": {"y": 0.55, "rx": 76}, "j": J(arms([-76,0,6],[0,0,0]), hips([-98,0,4],108), ank(20))}], rep=[0,1,1,0])
C["GX-22"] = dict(base="floor", view="three", dur=[0.6,0.3,0.6,0.3], peak=1, mirror=True, props=["mat"], keys=[HIGH,
  {"root": {"y": 0.46, "rx": 70, "rz": -5}, "j": J(arms([-70,0,6],[0,0,0]), ank(40), {"rHip":[0,0,-3],"rKnee":[0,0,0],"lHip":[-82,0,48],"lKnee":[112,0,0]})}], rep=[0,1,1,0])
C["GX-23"] = dict(base="floor", view="side", dur=[1.0,0.4,1.0,0.4], peak=1, props=["mat"], keys=[HIGH,
  {"root": {"y": 0.8, "rx": 125}, "j": J(arms([-166,0,6],[0,0,0]), hips([-90,0,3],0), ank(-20), {"neck":[15,0,0]})}], rep=[0,1,1,0])
SP = {"y": 0.39, "rz": -74.5, "rx": 0}
C["GX-24"] = dict(base="floor", view="front", dur=[1.0,0.3,1.0,0.3], peak=1, keys=[
  {"root": SP, "j": J(hips([0,0,0],0), {"lShoulder":[0,0,74.5],"lElbow":[-90,0,0],"rShoulder":[12,0,-38],"rElbow":[0,0,100]})},
  {"root": {"y": 0.31, "rz": -72, "rx": 0}, "j": J({"lHip":[0,0,-8],"rHip":[0,0,8],"lKnee":[0,0,0],"rKnee":[0,0,0],"spine":[0,0,6]}, {"lShoulder":[0,0,72],"lElbow":[-90,0,0],"rShoulder":[12,0,-38],"rElbow":[0,0,100]})}], rep=[0,1,1,0])
C["GX-25"] = dict(base="floor", view="front", dur=[0.9,0.4,0.9,0.3], peak=1, keys=[
  {"root": SP, "j": J(hips([0,0,0],0), {"lShoulder":[0,0,74.5],"lElbow":[-90,0,0],"rShoulder":[12,0,-38],"rElbow":[0,0,100]})},
  {"root": SP, "j": J({"lHip":[0,0,0],"lKnee":[0,0,0],"rHip":[0,0,-38],"rKnee":[0,0,0]}, {"lShoulder":[0,0,74.5],"lElbow":[-90,0,0],"rShoulder":[12,0,-38],"rElbow":[0,0,100]})}], rep=[0,1,1,0])
C["GX-26"] = dict(base="floor", view="high", dur=1.3, peak=0, props=["mat"], keys=[
  {"root": SUP, "j": J(T_ARMS, {"lHip":[-90,0,35],"rHip":[-90,0,35],"lKnee":[0,0,0],"rKnee":[0,0,0]})},
  {"root": SUP, "j": J(T_ARMS, {"lHip":[-90,0,-35],"rHip":[-90,0,-35],"lKnee":[0,0,0],"rKnee":[0,0,0]})}], rep=[0,1])
C["GX-27"] = dict(base="floor", view="high", dur=[2.0,1.2,2.0,1.2], peak=0, props=["mat"], keys=[
  {"root": SUP, "j": J(T_ARMS, {"lHip":[-90,0,40],"rHip":[-90,0,40],"lKnee":[90,0,0],"rKnee":[90,0,0],"head":[0,-25,0]})},
  {"root": SUP, "j": J(T_ARMS, {"lHip":[-90,0,-40],"rHip":[-90,0,-40],"lKnee":[90,0,0],"rKnee":[90,0,0],"head":[0,25,0]})}], rep=[0,0,1,1])
C["GX-28"] = dict(base="quad", view="side", dur=[1.4,1.0,1.4,0.6], peak=1, props=["mat"], keys=[
  {},
  {"root": {"y": 0.40, "z": -0.25, "rx": 100}, "j": J(hips([-135,0,4],125), ank(62), arms([-166,0,8],[0,0,0]), {"neck":[20,0,0],"head":[0,0,0]})}], rep=[0,1,1,0])
KL = {"y": 0.5, "rx": 0, "z": 0.0}
C["GX-30"] = dict(base="floor", view="side", dur=[1.4,1.4,1.2,0.6], peak=1, mirror=True, props=["mat"], keys=[
  {"root": KL, "j": J(arms([12,0,38],[0,0,-100]), {"lHip":[-93.7,0,4],"lKnee":[88,0,0],"lAnkle":[5.6,0,0],"rHip":[2.8,0,-4],"rKnee":[87,0,0],"rAnkle":[62,0,0]})},
  {"root": {"y": 0.45, "rx": 0, "z": 0.12}, "j": J(arms([12,0,38],[0,0,-100]), {"lHip":[-99.8,0,4],"lKnee":[110,0,0],"lAnkle":[-10,0,0],"rHip":[21.3,0,-4],"rKnee":[68.7,0,0],"rAnkle":[62,0,0]})}], rep=[0,1,1,0])
C["GX-31"] = dict(base="longsit", view="three", dur=[1.6,1.4,1.4,0.8], peak=1, props=["mat"], keys=[
  {"j": J(hips([-70,0,38],0), ank(20), arms([-50,0,20],[-10,0,0]), {"spine":[10,0,0]})},
  {"root": {"y": 0.13, "rx": 15}, "j": J(hips([-105,0,38],0), ank(20), arms([-120,0,15],[0,0,0]), {"spine":[25,0,0],"chest":[10,0,0]})}], rep=[0,1,1,0])
C["GX-32"] = dict(base="longsit", view="front", dur=[1.4,1.2,1.4,0.6], peak=1, props=["mat"], keys=[
  {"root": {"y": 0.13, "rx": -5}, "j": J({"lHip":[191.2,-31.5,78.5],"rHip":[191.2,31.5,-78.5],"lKnee":[138.3,0,0],"rKnee":[138.3,0,0]}, ank(10), arms([-62,0,-12],[-15,0,0]), {"spine":[5,0,0]})},
  {"root": {"y": 0.13, "rx": -5}, "j": J({"lHip":[191.2,-31.5,78.5],"rHip":[191.2,31.5,-78.5],"lKnee":[138.3,0,0],"rKnee":[138.3,0,0]}, ank(10), arms([-78,0,-12],[-10,0,0]), {"spine":[22,0,0],"chest":[10,0,0]})}], rep=[0,1,1,0])
C["GX-33"] = dict(base="floor", view="three", dur=1.2, peak=0, props=["mat"], keys=[
  {"root": {"y": 0.11, "rx": -90, "rz": 6}, "j": J({"lHip":[-125,0,40],"rHip":[-125,0,-40],"lKnee":[95,0,0],"rKnee":[95,0,0]}, ank(-20), arms([-120,0,30],[-15,0,0]))},
  {"root": {"y": 0.11, "rx": -90, "rz": -6}, "j": J({"lHip":[-125,0,40],"rHip":[-125,0,-40],"lKnee":[95,0,0],"rKnee":[95,0,0]}, ank(-20), arms([-120,0,30],[-15,0,0]))}], rep=[0,1])
C["GX-34"] = dict(base="floor", view="side", dur=1.5, peak=1, props=["mat","rollerThigh"], keys=[
  {"root": {"y": 0.28, "rx": 84, "z": 0.0}, "j": J(arms([-84,0,6],[-90,0,0]), hips([0,0,3],0), ank(10))},
  {"root": {"y": 0.28, "rx": 84, "z": 0.18}, "j": J(arms([-96,0,6],[-78,0,0]), hips([0,0,3],0), ank(10))}], rep=[0,1])
C["GX-35"] = dict(base="longsit", view="side", dur=1.5, peak=1, props=["mat","rollerCalf"], keys=[
  {"root": {"y": 0.24, "rx": -35, "z": 0.0}, "j": J(hips([-52,0,4],0), ank(15), arms([45,0,12],[0,0,0]), {"spine":[8,0,0]})},
  {"root": {"y": 0.24, "rx": -35, "z": -0.14}, "j": J(hips([-52,0,4],0), ank(15), arms([30,0,12],[0,0,0]), {"spine":[8,0,0]})}], rep=[0,1])
C["GX-36"] = dict(base="floor", view="side", dur=1.6, peak=1, props=["mat","rollerBack"], keys=[
  {"root": {"y": 0.3, "rx": -98, "z": 0.0}, "j": J(hips([-12.2,0,4],84.6), ank(26), arms([-150,0,40],[-120,0,0]), {"neck":[15,0,0]})},
  {"root": {"y": 0.3, "rx": -98, "z": 0.12}, "j": J(hips([-17.2,0,4],104.7), ank(11), arms([-150,0,40],[-120,0,0]), {"neck":[15,0,0]})}], rep=[0,1])
C["GX-37"] = dict(base="floor", view="side", dur=[1.4,1.2,1.4,0.6], peak=1, props=["mat","rollerBack"], keys=[
  {"root": {"y": 0.11, "rx": -72}, "j": J(hips([-63,0,4],96), ank(39), arms([-150,0,40],[-120,0,0]), {"spine":[8,0,0],"chest":[10,0,0],"neck":[10,0,0]})},
  {"root": {"y": 0.11, "rx": -72}, "j": J(hips([-63,0,4],96), ank(39), arms([-150,0,40],[-120,0,0]), {"spine":[-6,0,0],"chest":[-9,0,0],"neck":[-6,0,0]})}], rep=[0,1,1,0])
C["GX-38"] = dict(base="floor", view="side", dur=1.4, peak=1, props=["mat","rollerUnder"], keys=[
  {"root": {"y": 0.24, "rx": -28, "z": 0.0}, "j": J(hips([-102.4,0,6],120), ank(10), arms([42,0,12],[0,0,0]), {"spine":[6,0,0]})},
  {"root": {"y": 0.24, "rx": -28, "z": -0.08}, "j": J(hips([-99.4,0,6],107.6), ank(20), arms([36,0,12],[0,0,0]), {"spine":[6,0,0]})}], rep=[0,1])
C["GX-39"] = dict(base="stand", view="side", dur=[0.9,0.4,1.0,0.4], peak=1, ground=True, props=["strapsHands"], keys=[
  {"root": {"rx": -28}, "j": J(arms([-118,0,10],[0,0,0]), ank(-25))},
  {"root": {"rx": -14}, "j": J(arms([-40,0,30],[-115,0,0]), ank(-15))}], rep=[0,1,1,0])
C["GX-40"] = dict(base="stand", view="side", dur=[0.9,0.4,1.0,0.4], peak=1, ground=True, props=["strapsBack"], keys=[
  {"root": {"rx": 30}, "j": J(arms([-62,0,10],[0,0,0]), ank(-25))},
  {"root": {"rx": 46, "z": 0.02}, "j": J(arms([-35,0,40],[-95,0,0]), ank(-35))}], rep=[0,1,1,0])
# TRX: Füße in den Schlaufen (erhöht)
HIGHT = {"root": {"y": 0.56, "rx": 83, "z": 0.0}, "j": J(arms([-83,0,6],[0,0,0]), hips([0,0,3],0), ank(10))}
C["GX-41"] = dict(base="floor", view="side", dur=[0.7,0.3,0.7,0.3], peak=1, props=["mat","strapsFeet"], keys=[HIGHT,
  {"root": {"y": 0.68, "rx": 98}, "j": J(arms([-98,0,6],[0,0,0]), hips([-100,0,4],110), ank(20))}], rep=[0,1,1,0])
C["GX-42"] = dict(base="floor", view="side", dur=[1.0,0.4,1.0,0.4], peak=1, props=["mat","strapsFeet"], keys=[HIGHT,
  {"root": {"y": 0.98, "rx": 140}, "j": J(arms([-172,0,6],[0,0,0]), hips([-100,0,3],0), ank(10), {"neck":[15,0,0]})}], rep=[0,1,1,0])
C["GX-43"] = dict(base="floor", view="side", dur=1.2, peak=1, props=["mat","strapsFeet"], keys=[
  {"root": {"y": 0.36, "rx": 90, "z": 0.0}, "j": J(arms([-90,0,6],[-90,0,0]), hips([0,0,3],0), ank(10))},
  {"root": {"y": 0.37, "rx": 89, "z": -0.08}, "j": J(arms([-102,0,6],[-80,0,0]), hips([0,0,3],0), ank(10))}], rep=[0,1])
C["GX-44"] = dict(base="floor", view="side", dur=[0.9,0.2,0.9,0.3], peak=1, props=["mat"], keys=[HIGH,
  {"root": {"y": 0.245, "rx": 80.9, "z": 0.074}, "j": J(arms([-2.2,0,14],[-122.5,0,0]), hips([0,0,3],0), ank(40))}], rep=[0,1,1,0])
