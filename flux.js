// Flux. A closed space curve carries a twisting bundle of glass-like filaments.
// All geometry comes from the vertex and instance indices. No model or textures.
const curve = `#version 300 es
precision highp float;
uniform vec2 size, pointer, orbit;
uniform float time, energy, shape, trail;
uniform highp int layer, segments;
out vec3 light;
out vec2 lattice;
uniform vec2 impulse;
const float TAU = 6.283185307;
float noise1(float p) {
    uint h = uint(p) * 2654435761u;
    h = (h ^ (h >> 16)) * 2246822519u;
    h = (h ^ (h >> 13)) * 3266489917u;
    return float(h ^ (h >> 16)) * (1./4294967296.);
}
mat2 rotate(float a) {
    return mat2(cos(a),sin(a),-sin(a),cos(a));
}
void main() {
    bool mesh = layer == 0, dust = layer == 2;
    float id = float(gl_InstanceID);
    float age = dust ? float(gl_VertexID/2)/7. : 0.;
    float spark = noise1(id+343.);
    float hero = smoothstep(.965,1.,spark);
    float r = noise1(id+103.), k = noise1(id+4031.), q = noise1(id+731.);
    float u = TAU * (dust ? q : float(mesh ? gl_VertexID/2 : gl_VertexID)/float(segments));
    lattice=vec2(u/TAU,float(gl_VertexID%2));
    float a = TAU * (mesh ? (id+float(gl_VertexID%2))/32. : r);
    float phase = (time*.64 + .34) * .85;
    // Re-evaluate the actual moving curve at eight times along each ribbon.
    if (dust) {
        phase -= age*(.004+.31*trail)*(.082+hero*1.16)*(.43+.94*r);
        u += phase*(.33+.15*k);
    }
    vec2 wave = vec2(sin(u),cos(u)), wave2 = vec2(sin(2.*u),cos(2.*u));
    // Open the coil by expanding its first harmonic and the over/under separation.
    // The derivative follows both radii so each cross-section stays normal to the path.
    float opening = shape - .5;
    float lobe = 1. + 1.44*opening;
    float radius = 2. + .56*opening;
    float depth = 1.17 + 1.6*opening;
    vec3 center = vec3(lobe*wave.x + radius*wave2.x, lobe*wave.y - radius*wave2.y, -depth*sin(3.*u));
    vec3 axis = normalize(vec3(lobe*wave.y + 2.*radius*wave2.y, -lobe*wave.x + 2.*radius*wave2.x, -3.*depth*cos(3.*u)));
    vec3 normal = normalize(vec3(-axis.y,axis.x,0.)), b = cross(axis,normal);
    float motion = 3.*u-1.16*phase;
    float width = (.57 + .21*cos(motion+.5)+.08*sin(u+phase*.47)) * (.77+.36*energy);
    float dist=abs(fract(u/TAU-impulse.x+.5)-.5);
    float ripple=(dist-impulse.y*.265)*41.;
    float impact=exp(-ripple*ripple);
    width*=1.+.31*impact;
    float bundle = a + .36*sin(2.*a+2.*u+phase) + .21*sin(5.*a-3.*u+phase*.5);
    float twist = 3.*u - .57*phase + 1.12*sin(3.*u+phase*.3);
    float radial = mesh ? .44 : .53 + .896*k*k*k;
    if(!mesh) {
        bundle += .2*sin(7.*u+q*TAU+phase);
        radial += .17*cos(5.*u+q*TAU-phase) + .045*sin(13.*u+4.*a+5.*k);
    }
    if(dust) {
        float spray = noise1(id+119.);
        radial += pow(spray,4.) * (1.95 + energy*1.3);
    }
    float angle = twist + bundle;
    vec3 offset = normal*cos(angle) + b*sin(angle);
    float flute = .77 + .2*sin(3.*bundle+u) + .17*cos(bundle+5.*u+phase);
    vec3 p = center + offset*(width*flute*radial);
    mat2 turn = rotate(.11 + .38*sin(phase*.32) - .63*pointer.x + orbit.x);
    mat2 pitch = rotate(-.19 + .25*cos(phase*.24) + .52*pointer.y + orbit.y);
    mat2 roll = rotate(-.95 + .3*sin(.21*phase));
    p.xz = turn*p.xz; p.yz = pitch*p.yz; p.xy = roll*p.xy;
    offset.xz=turn*offset.xz; offset.yz=pitch*offset.yz;
    float aspect = size.x / size.y;
    float portrait = 1.-smoothstep(.84,1.4,aspect);
    vec2 origin = mix(vec2(.238,.01),vec2(-.045,.34),portrait);
    float scale = mix(min(.261,.144*aspect),.213*aspect,portrait);
    // Fit the swept core at any orbit angle. Wisps can still trail offscreen.
    float extent = lobe + radius + .49;
    float fit = min((.997-abs(origin.x))*aspect/mix(1.48,1.19,portrait), .997-abs(origin.y));
    scale = min(scale, fit*sqrt(1.-.056*.056*extent*extent)/extent);
    float perspective = 1.-p.z*.056;
    vec2 xy = p.xy * vec2(mix(1.48,1.19,portrait)/aspect,1.) * scale;
    gl_Position = vec4(xy + origin*perspective, -.15*p.z, perspective);
    float distanceFade = smoothstep(-2.8,1.8,p.z);
    float rim = pow(1.-abs(offset.z),2.);
    float pulse = .5+.5*cos(4.*u+sin(a)-phase*1.65);
    float hue = .41+.36*sin(2.*u+.75+1.6*sin(u)+.3*phase)+.23*cos(a+3.*u);
    vec3 blue = mix(vec3(.012,.065,1.),vec3(.01,.6,1.),(1.-smoothstep(-.09,.3,hue)));
    vec3 pink = mix(vec3(.28,.016,1.),vec3(1.,.013,.39),smoothstep(.54,.92,hue));
    vec3 ink = mix(blue,pink,smoothstep(.22,.63,hue));
    float pearl = smoothstep(.71,.99,.5+.5*sin(4.*u+bundle+phase*.34));
    ink = mix(ink,vec3(.83,.94,1.),pearl*.89);
    if(mesh) {
        light = ink * (.005+.068*rim+.013*pulse);
    } else if(!dust) {
        float stripe = .023 + .165*pow(q,6.) + .28*step(.978,q);
        light = ink * stripe * (.64+2.29*rim+.94*pulse) * (.5+.5*energy);
    } else {
        float intensity = .45 + .55*sin(phase*3.+id)*sin(phase*3.+id);
        vec3 tangent = axis;
        tangent.xz=turn*tangent.xz; tangent.yz=pitch*tangent.yz; tangent.xy=roll*tangent.xy;
        vec2 side=normalize(vec2(-tangent.y,tangent.x*1.48)+.00001);
        float widthPx=(.56+hero*1.38)*max(.8,min(size.x,size.y)/940.)*(1.-age*.91);
        gl_Position.xy+=side*(float(gl_VertexID%2)*2.-1.)*widthPx*2./size;
        float fade=pow(1.-age,1.75);
        light=mix(ink,vec3(1.),.15+.55*hero*fade)*(.089+2.25*pow(spark,6.))*fade*intensity;
    }
    light=mix(light,light*vec3(1.8,1.8,1.1)+vec3(.13,.37,.18)*(dust?1.-age:mesh?1.:.26),impact);
    light *= (.34+.96*distanceFade)*(.68+.62*pulse);
}`;

const shade = `#version 300 es
precision highp float;
in vec3 light;
in vec2 lattice;
uniform highp int mode, segments;
out vec4 pixel;
void main() {
    if(mode==1){
      pixel=vec4(lattice.x,1.,0.,1.);
      return;
    }
    if(mode==2){
      vec2 uv=lattice*vec2(float(segments),1.);
      vec3 d=vec3(uv,uv.x+uv.y);
      vec3 a=abs(fract(d+.5)-.5)/max(fwidth(d),vec3(.0001));
      float line=1.-smoothstep(.2,.85,min(a.x,min(a.y,a.z)));
      pixel=vec4(mix(vec3(.009,.016,.032),vec3(.1,.55,.96),line),1.);
      return;
    }
    vec3 c=light;

    pixel=vec4(c,1.);
}`;

const screen = `#version 300 es
out vec2 uv;
void main() {
    uv = vec2(gl_VertexID<<1 & 2, gl_VertexID & 2);
    gl_Position = vec4(uv*2.-1.,0.,1.);
}`;

const resolve = `#version 300 es
precision highp float;
in vec2 uv;
uniform sampler2D fullSize, nearGlow, midGlow, farGlow, haze, mist;
uniform float energy, split;
out vec4 pixel;
void main() {
    vec3 c = texture(fullSize,uv).rgb;
    vec3 halo = .49*texture(nearGlow,uv).rgb+.65*texture(midGlow,uv).rgb+
                .76*texture(farGlow,uv).rgb+1.16*texture(haze,uv).rgb+1.22*texture(mist,uv).rgb;
    if(uv.x >= split) c += halo*(.3+energy*.72);
    c = vec3(1.) - exp(-c*1.52);
    pixel=vec4(pow(c,vec3(.93)) + vec3(.008,.01,.022),1.);
}`;

const blur = `#version 300 es
precision highp float;
uniform sampler2D source;
in vec2 uv;
out vec4 pixel;
void main() {
    vec2 d = .88/vec2(textureSize(source,0));
    pixel = .25*(texture(source,uv+d)+texture(source,uv-d)+
                 texture(source,uv+vec2(d.x,-d.y))+texture(source,uv+vec2(-d.x,d.y)));
}`;

export function createFlux(gl) {
    const resources = [];
    function program(v,f) {
        const p = gl.createProgram();
        resources.push(()=>gl.deleteProgram(p));
        for(const [kind,src] of [[gl.VERTEX_SHADER,v],[gl.FRAGMENT_SHADER,f]]){
            const shader=gl.createShader(kind);
            gl.shaderSource(shader,src);
            gl.compileShader(shader);
            if(!gl.getShaderParameter(shader,gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(shader));
            gl.attachShader(p,shader);
            gl.deleteShader(shader);
        }
        gl.linkProgram(p);
        if(!gl.getProgramParameter(p,gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(p));
        const locations = {};
        for(let i=0;i<gl.getProgramParameter(p,gl.ACTIVE_UNIFORMS);i++){
            const name=gl.getActiveUniform(p,i).name;
            locations[name]=gl.getUniformLocation(p,name);
        }
        return {use:()=>gl.useProgram(p),...locations};
    }
    const knot = program(curve,shade), down = program(screen,blur), finish = program(screen,resolve);
    const depth = gl.createRenderbuffer();
    resources.push(()=>gl.deleteRenderbuffer(depth));
    const targets = ['fullSize','nearGlow','midGlow','farGlow','haze','mist'].map((name,i)=>{
        const fb=gl.createFramebuffer(), tex=gl.createTexture();
        resources.push(()=>{ gl.deleteTexture(tex); gl.deleteFramebuffer(fb); });
        gl.bindTexture(gl.TEXTURE_2D,tex);
        gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);
        gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
        gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);
        gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
        gl.bindFramebuffer(gl.FRAMEBUFFER,fb);
        gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,tex,0);
        if(i===0){
            gl.bindRenderbuffer(gl.RENDERBUFFER,depth);
            gl.framebufferRenderbuffer(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.RENDERBUFFER,depth);
            gl.bindRenderbuffer(gl.RENDERBUFFER,null);
        }
        return {name,fb,tex,w:0,h:0};
    });
    gl.bindTexture(gl.TEXTURE_2D,null);
    gl.bindFramebuffer(gl.FRAMEBUFFER,null);
    let strike=-10, origin=0, lastTap
    const draw = (time,x,y,pass,energy=.65,yaw=0,pitch=0,shape=.5,split=.5,trail=.65,tap)=>{
        const w=gl.drawingBufferWidth, h=gl.drawingBufferHeight;
        if(!w || !h)return;
        gl.activeTexture(gl.TEXTURE0);
        gl.bindVertexArray(null);
        gl.disable(gl.CULL_FACE);
        gl.disable(gl.SCISSOR_TEST);
        gl.disable(gl.BLEND);
        gl.colorMask(true,true,true,true);
        gl.enable(gl.DEPTH_TEST);
        gl.depthFunc(gl.LESS);
        gl.depthMask(true);
        if(targets[0].w!==w || targets[0].h!==h) {
            gl.bindRenderbuffer(gl.RENDERBUFFER,depth);
            gl.renderbufferStorage(gl.RENDERBUFFER,gl.DEPTH_COMPONENT16,w,h);
            gl.bindRenderbuffer(gl.RENDERBUFFER,null);
            targets.forEach((t,i)=>{
                t.w=Math.max(1,w>>i); t.h=Math.max(1,h>>i);
                gl.bindTexture(gl.TEXTURE_2D,t.tex);
                gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA8,t.w,t.h,0,gl.RGBA,gl.UNSIGNED_BYTE,null);
            });
            gl.bindTexture(gl.TEXTURE_2D,null);
        }
        gl.bindFramebuffer(gl.FRAMEBUFFER,targets[0].fb);
        gl.viewport(0,0,w,h);
        gl.clearDepth(1);
        gl.clearColor(0,0,0,1);
        gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
        knot.use();
        const small=Math.min(w,h)<600, segments=small?192:320;
        gl.uniform1i(knot.segments,segments);
        gl.uniform2f(knot.size,w,h); gl.uniform2f(knot.pointer,x,y);
        gl.uniform2f(knot.orbit,yaw,pitch);
        gl.uniform1f(knot.shape,Math.max(0,Math.min(1,shape)));
        gl.uniform1f(knot.trail,trail); gl.uniform1f(knot.time,time); gl.uniform1f(knot.energy,energy);
        gl.uniform1i(knot.layer,0);
        // Reuse the depth-tested core to pick the front strand. Only read a
        // small buffer on a tap, never while orbiting or during playback.
        if(!tap)strike=-10;
        if(tap&&tap!==lastTap){
            const pw=Math.min(w,128),ph=Math.min(h,128);
            gl.viewport(0,0,pw,ph);
            gl.uniform1i(knot.mode,1);
            gl.uniform2f(knot.impulse,0.,10.);
            gl.drawArraysInstanced(gl.TRIANGLE_STRIP,0,(segments+1)*2,32);
            const samples=new Uint8Array(pw*ph*4);
            gl.readPixels(0,0,pw,ph,gl.RGBA,gl.UNSIGNED_BYTE,samples);
            let nearest=Infinity;
            for(let i=0;i<pw*ph;i++){
                if(samples[i*4+1]===0)continue;
                const deltaX=((i%pw+.5)/pw-tap.x)*w;
                const deltaY=((Math.floor(i/pw)+.5)/ph-tap.y)*h;
                const distance=deltaX*deltaX+deltaY*deltaY;
                if(distance<nearest){
                    nearest=distance;
                    origin=samples[i*4]/255;
                }
            }
            strike=time;
            gl.viewport(0,0,w,h);
            gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
        }
        lastTap=tap;
        gl.uniform1i(knot.mode,pass===4?2:0);
        gl.uniform2f(knot.impulse,origin,Math.min(9,time-strike));
        if(pass!==2)gl.drawArraysInstanced(gl.TRIANGLE_STRIP,0,(segments+1)*2,32);
        gl.depthMask(false);
        gl.enable(gl.BLEND);
        gl.blendEquation(gl.FUNC_ADD);
        gl.blendFunc(gl.ONE,gl.ONE);
        gl.uniform1i(knot.layer,1);
        if(pass!==2&&pass!==4)gl.drawArraysInstanced(gl.LINE_STRIP,0,segments+1,small?190:320);
        gl.uniform1i(knot.layer,2);
        if(pass!==1&&pass!==4)gl.drawArraysInstanced(gl.TRIANGLE_STRIP,0,16,small?3400:8300);
        gl.depthMask(true);
        gl.disable(gl.BLEND);
        gl.disable(gl.DEPTH_TEST);
        gl.blendFunc(gl.ONE,gl.ZERO);
        down.use();
        gl.uniform1i(down.source,0);
        for(let i=1;i<targets.length;i++){
            const t=targets[i];
            gl.bindFramebuffer(gl.FRAMEBUFFER,t.fb);
            gl.viewport(0,0,t.w,t.h);
            gl.bindTexture(gl.TEXTURE_2D,targets[i-1].tex);
            gl.drawArrays(gl.TRIANGLES,0,3);
        }
        gl.bindFramebuffer(gl.FRAMEBUFFER,null);
        gl.viewport(0,0,w,h);
        finish.use();
        gl.uniform1f(finish.energy,pass===1?0.:energy);
        gl.uniform1f(finish.split,pass===3?split:pass===1||pass===4?1:0);
        targets.forEach((target,i)=>{
            gl.activeTexture(gl.TEXTURE0+i);
            gl.bindTexture(gl.TEXTURE_2D,target.tex);
            gl.uniform1i(finish[target.name],i);
        });
        gl.drawArrays(gl.TRIANGLES,0,3);
        for(let i=targets.length-1;i>=0;i--){
            gl.activeTexture(gl.TEXTURE0+i);
            gl.bindTexture(gl.TEXTURE_2D,null);
        }
        gl.useProgram(null);
        gl.clearColor(0,0,0,0);
    };
    draw.dispose = ()=>resources.splice(0).forEach(release=>release());
    return draw;
}
