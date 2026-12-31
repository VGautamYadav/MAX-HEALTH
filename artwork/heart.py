import bpy as b,math as m
from mathutils import Vector
b.ops.wm.read_factory_settings(use_empty=True)
s=b.context.scene
s.render.engine='CYCLES'
s.cycles.samples=24
s.cycles.use_denoising=False
s.render.resolution_x=1200
s.render.resolution_y=900
s.render.resolution_percentage=100
s.render.film_transparent=True
s.world=b.data.worlds.new('sky')
s.world.color=(.23,.24,.36)
def mat(c):
 a=b.data.materials.new('finish');a.use_nodes=True
 p=a.node_tree.nodes.get('Principled BSDF')
 p.inputs['Base Color'].default_value=(*c,1)
 p.inputs['Roughness'].default_value=.27
 return a
red=mat((.87,.009,.044));white=mat((.98,1,1));blue=mat((.015,.075,.87));mint=mat((.04,.79,.61))
def mesh(v,f,ma,smooth=True):
 d=b.data.meshes.new('mesh');d.from_pydata(v,[],f)
 o=b.data.objects.new('obj',d);s.collection.objects.link(o);d.materials.append(ma)
 if smooth:
  for p in d.polygons:p.use_smooth=True
 return o
N=144
v=[];f=[]
for j in range(65):
 a=(j-32)*m.pi/64
 for i in range(N):
  t=i*2*m.pi/N
  x=1.63*m.sin(t)*(.98+.20*m.cos(t)-.40*m.cos(t)**2)
  y=1.38*m.cos(t)-.38*m.cos(2*t)-.22*m.cos(3*t)-.085*m.cos(4*t)
  r=m.cos(a)
  v.append((r*x,r*(y+.27)+.16*(1-r),.83*m.sin(a)*(1+.19*r*r*x*x)))
  k=j*N+i;l=j*N+(i+1)%N
  if j:f.append((k,l,l-N,k-N))
o=mesh(v,f,red)
b.context.view_layer.update()
pts=[]
path=[(-1.22,.09),(-.76,.09),(-.54,.4),(-.25,-.28),(.1,.84),(.42,-.52),(.69,.09),(1.24,.09)]
for (x,y),(X,Y) in zip(path,path[1:]):
 for j in range(25):
  u=x+(X-x)*j/25;w=y+(Y-y)*j/25
  hit,p,_,_=o.ray_cast((u,w,3),(0,0,-1))
  pts.append((u,w,p.z+.025))
for p in [*pts[::25],pts[-1]]:
 b.ops.mesh.primitive_uv_sphere_add(radius=.079,location=p)
 q=b.context.object;q.data.materials.append(white);q.parent=o
d=b.data.curves.new('trace','CURVE');d.dimensions='3D';d.bevel_depth=.079;d.bevel_resolution=5;d.materials.append(white)
a=d.splines.new('POLY');a.points.add(len(pts)-1)
for p,u in zip(a.points,pts):p.co=(*u,1)
q=b.data.objects.new('trace',d);s.collection.objects.link(q);q.parent=o
o.rotation_euler=(.07,-.22,-.15)
def cross(x,y,r,ma,rot):
 pts=[(-1,3),(-1,1),(-3,1),(-3,-1),(-1,-1),(-1,-3),(1,-3),(1,-1),(3,-1),(3,1),(1,1),(1,3)]
 q=mesh([(u*r,v*r,z*r) for z in [-1,1] for u,v in pts],[list(reversed(range(12))),list(range(12,24))]+[(i,(i+1)%12,(i+1)%12+12,i+12) for i in range(12)],ma,False)
 q.location=(x,y,0);q.rotation_euler=(.36,-.44,rot)
 mod=q.modifiers.new('round','BEVEL');mod.width=.55*r;mod.segments=8;mod.harden_normals=True
cross(-2.48,.95,.165,blue,.39)
cross(2.35,-1.1,.135,white,-.36)
def pill(x,y,r,rot,ma):
 for sign,color in [(1,ma),(-1,white)]:
  vs=[];fs=[]
  for j in range(18):
   a=max(j-1,0)*m.pi/32
   for i in range(48):
    t=i*m.pi/24;k=j*48+i;l=j*48+(i+1)%48
    vs.append((r*m.sin(t)*m.cos(a),sign*r*(1.12+m.sin(a) if j else 0),r*m.cos(t)*m.cos(a)))
    if j:fs.append([k,k-48,l-48,l][::sign])
  q=mesh(vs,fs,color);q.location=(x,y,0);q.rotation_euler=(.23,0,rot)
pill(2.29,1.38,.264,-.73,blue)
pill(-2.22,-1.39,.208,.87,mint)
for x,y,r,c in [(1.11,2.02,.115,white),(-2.94,-.52,.137,white),(-1.02,-2.05,.103,blue),(2.91,.13,.12,mint)]:
 b.ops.mesh.primitive_uv_sphere_add(radius=r,location=(x,y,0));b.context.object.data.materials.append(c)
for pos,power,size in [((-4,5,5),520,4),((4,3,-2),900,3),((-3,-4,-1),440,3),((4,-3,5),180,5)]:
 b.ops.object.light_add(type='AREA',location=pos);q=b.context.object;q.data.energy=power;q.data.shape='DISK';q.data.size=size;q.rotation_euler=(-Vector(pos)).to_track_quat('-Z','Y').to_euler()
b.ops.object.camera_add(location=(0,0,10));s.camera=b.context.object;s.camera.data.type='ORTHO';s.camera.data.ortho_scale=7.25
s.render.filepath='/tmp/heart.png'
b.ops.render.render(write_still=True)
