// Flux. A closed space curve carries a twisting bundle of glass-like filaments.
// All geometry comes from the vertex and instance indices. No model or textures.
const sides=48;
const curve = `#version 300 es
precision highp float;
uniform vec2 size, pointer, orbit;
uniform float time, energy, shape, trail;
uniform highp int layer, segments;
out vec3 light;
out vec2 lattice;
out vec3 facing;
out vec2 ribbon;
uniform vec2 impulse;
const float TAU = 6.283185307;
const float SIDES = ${sides}.;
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
    float u = TAU * (dust ? q : float(gl_VertexID/2)/float(segments));
    lattice=vec2(u/TAU,float(gl_VertexID%2));
    float a = TAU * (mesh ? (id+float(gl_VertexID%2))/SIDES : r);
    float phase = (time*.64 + .34) * .85;
    float lag = 0.;
    // Re-evaluate the actual moving curve at eight times along each ribbon.
    if (dust) {
        lag = age*(.01+.34*trail)*(.075+hero*1.18)*(.43+.94*r);
        phase -= lag;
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
    // Sample both traveling wave fronts at the age of this section of trail.
    float elapsed=impulse.y-lag/.544;
    float ripple=(dist-elapsed*.265)*56.;
    float impact=elapsed<0.?0.:exp(-ripple*ripple);
    float wake=elapsed<0.?0.:exp(-abs(ripple+1.35)*.43)*(1.-smoothstep(-1.,.5,ripple));
    width*=1.+.27*impact-.13*wake;
    // A fluted glass core with three twisting crests. Keep the angular
    // parameter monotonic so the seams never fold through the surface.
    float bundle = a;
    float twist = 5.*u - .57*phase + 1.12*sin(3.*u+phase*.3);
    float radial = mesh ? .61 : .69 + .73*k*k*k;
    if(!mesh) {
        bundle += .27*sin(3.*a+2.*u+phase)+.18*sin(7.*u+q*TAU+phase);
        radial += .14*cos(5.*u+q*TAU-phase) + .036*sin(13.*u+4.*a+5.*k);
    }
    if(dust) {
        float spray = noise1(id+119.);
        radial += pow(spray,4.) * (1.95 + energy*1.3) + (impact+2.5*wake)*(.24+spray);
    }
    float angle = twist + bundle;
    vec3 offset = normal*cos(angle) + b*sin(angle);
    float ridge=3.*bundle+u;
    float flute = .79 + .16*sin(ridge) + .09*cos(bundle+5.*u+phase);
    vec3 p = center + offset*(width*flute*radial);
    mat2 turn = rotate(.11 + .38*sin(phase*.32) - .63*pointer.x + orbit.x);
    mat2 pitch = rotate(-.19 + .25*cos(phase*.24) + .52*pointer.y + orbit.y);
    mat2 roll = rotate(-.95 + .3*sin(.21*phase));
    p.xz = turn*p.xz; p.yz = pitch*p.yz; p.xy = roll*p.xy;
    if(mesh){
        // The angular derivative tilts the normal across each bevel.
        float slope=.48*cos(ridge)-.09*sin(bundle+5.*u+phase);
        offset=normalize(offset*flute-slope*cross(axis,offset));
    }
    offset.xz=turn*offset.xz; offset.yz=pitch*offset.yz; offset.xy=roll*offset.xy;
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
    float rim = pow(max(0.,1.-abs(offset.z)),2.);
    float pulse = .5+.5*cos(4.*u+sin(a)-phase*1.65);
    float hue = .41+.36*sin(2.*u+.75+1.6*sin(u)+.3*phase)+.23*cos(a+3.*u);
    vec3 blue = mix(vec3(.012,.065,1.),vec3(.01,.6,1.),(1.-smoothstep(-.09,.3,hue)));
    vec3 pink = mix(vec3(.28,.016,1.),vec3(1.,.013,.39),smoothstep(.54,.92,hue));
    vec3 ink = mix(blue,pink,smoothstep(.22,.63,hue));
    float pearl = smoothstep(.76,.99,.5+.5*sin(4.*u+bundle+phase*.34));
    ink = mix(ink,vec3(.83,.94,1.),pearl*.72);
    facing=offset;
    ribbon=mesh?vec2(a,phase):vec2(float(gl_VertexID%2)*2.-1.,age);
    if(mesh) {
        float ridgeLine=pow(.5+.5*sin(ridge),12.);
        light=ink*(.033+.31*rim+.36*ridgeLine)*(.7+energy*.55);
    } else {
        // Filaments and meteors use the same two-sided strip. Project the
        // tangent before expanding to give the fine strands a soft edge.
        vec3 tangent = axis;
        tangent.xz=turn*tangent.xz; tangent.yz=pitch*tangent.yz; tangent.xy=roll*tangent.xy;
        tangent.xy+=p.xy*(tangent.z*.056/perspective);
        vec2 side=normalize(vec2(-tangent.y,tangent.x*mix(1.48,1.19,portrait))+.00001);
        float widthPx=dust?(1.06+hero*2.24)*max(.73,min(size.x,size.y)/815.)*(1.-age*.82):1.03+.28*q;
        gl_Position.xy+=side*ribbon.x*widthPx*2./size;
        if(dust){
            float intensity = .38 + .62*sin(phase*3.+id)*sin(phase*3.+id);
            float fade=pow(1.-age,1.55);
            light=mix(ink,vec3(1.),.05+.49*hero*fade)*(.22+3.28*pow(spark,6.))*fade*intensity;
        }else{
            float stripe = .016 + .132*pow(q,6.) + .22*step(.978,q);
            light = ink * stripe * (.63+2.64*rim+.86*pulse) * (.5+.5*energy);
        }
    }
    light+=vec3(.08,.75,.63)*(impact+.18*wake)*(dust?1.-age:mesh?1.:.036);
    light *= (.32+1.04*distanceFade)*(.63+.71*pulse);
}`;

const shade = `#version 300 es
precision highp float;
in vec3 light;
in vec2 lattice;
in vec3 facing;
in vec2 ribbon;
uniform highp int mode, segments, layer;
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
    if(layer==0){
        // Two broad sources reflect as narrow strips in the polished crests.
        vec3 r=reflect(vec3(0.,0.,-1.),normalize(facing));
        float soft=dot(r,vec3(.37,.82,.43));
        float key=exp(-340.*soft*soft)*smoothstep(-.5,.8,r.y);
        float edge=pow(max(dot(r,vec3(-.69,-.62,.37)),0.),22.);
        // The grooves use periodic surface coordinates, so reflected light
        // travels across the grain during an orbit. Filter subpixel crests.
        float u=lattice.x*6.283185307;
        float grain=ribbon.x*23.+1.24*sin(u*4.-ribbon.y)+2.*sin(ribbon.x*3.+u);
        float line=pow(.5+.5*cos(grain),6.);
        float groove=mix(line,.225,smoothstep(.5,2.8,fwidth(grain)));
        c=c*(.74+1.94*groove)+(vec3(.37,.68,.98)*key*.55+vec3(.84,.36,.94)*edge*.4)*(.45+1.45*groove);
    }
    if(layer==2){
        float x=abs(ribbon.x);
        c*=(1.-smoothstep(.12,1.,x))*(.54+.93*exp(-x*x*24.-ribbon.y*8.));
    }
    if(layer==1)c*=1.-smoothstep(.0,.84,abs(ribbon.x));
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
    if(uv.x >= split){
        vec3 halo = .49*texture(nearGlow,uv).rgb+.65*texture(midGlow,uv).rgb+
                    .76*texture(farGlow,uv).rgb+1.16*texture(haze,uv).rgb+1.22*texture(mist,uv).rgb;
        c += halo*(.31+energy*.8);
    }
    // Compress highlights once, after combining emissive layers and glare.
    c = vec3(1.) - exp(-c*1.32);
    pixel=vec4(pow(c,vec3(.81)) + vec3(.008,.01,.022),1.);
}`;

const blur = `#version 300 es
precision highp float;
uniform sampler2D source;
uniform bool extract;
in vec2 uv;
out vec4 pixel;
void main() {
    vec2 d = (extract?.58:.88)/vec2(textureSize(source,0));
    vec3 c = .25*(texture(source,uv+d).rgb+texture(source,uv-d).rgb+
                 texture(source,uv+vec2(d.x,-d.y)).rgb+texture(source,uv+vec2(-d.x,d.y)).rgb);
    if(extract){
        float brightness=dot(c,vec3(.27,.48,.25));
        c*=smoothstep(.009,.17,brightness)/(1.+.36*brightness);
    }
    pixel=vec4(c,1.);
}`;

export function createFlux(gl) {
    const resources = [];
    const hdr = !!gl.getExtension('EXT_color_buffer_float');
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
                gl.texImage2D(gl.TEXTURE_2D,0,hdr?gl.RGBA16F:gl.RGBA8,t.w,t.h,0,gl.RGBA,hdr?gl.HALF_FLOAT:gl.UNSIGNED_BYTE,null);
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
            gl.drawArraysInstanced(gl.TRIANGLE_STRIP,0,(segments+1)*2,sides);
            const samples=hdr?new Float32Array(pw*ph*4):new Uint8Array(pw*ph*4);
            gl.readPixels(0,0,pw,ph,gl.RGBA,hdr?gl.FLOAT:gl.UNSIGNED_BYTE,samples);
            let nearest=Infinity;
            for(let i=0;i<pw*ph;i++){
                if(samples[i*4+1]===0)continue;
                const deltaX=((i%pw+.5)/pw-tap.x)*w;
                const deltaY=((Math.floor(i/pw)+.5)/ph-tap.y)*h;
                const distance=deltaX*deltaX+deltaY*deltaY;
                if(distance<nearest){
                    nearest=distance;
                    origin=samples[i*4]/(hdr?1:255);
                }
            }
            strike=tap.time??time;
            gl.viewport(0,0,w,h);
            gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
        }
        lastTap=tap;
        gl.uniform1i(knot.mode,pass===4?2:0);
        gl.uniform2f(knot.impulse,origin,Math.min(9,time-strike));
        if(pass!==2)gl.drawArraysInstanced(gl.TRIANGLE_STRIP,0,(segments+1)*2,sides);
        gl.depthMask(false);
        gl.enable(gl.BLEND);
        gl.blendEquation(gl.FUNC_ADD);
        gl.blendFunc(gl.ONE,gl.ONE);
        gl.uniform1i(knot.layer,1);
        if(pass!==2&&pass!==4)gl.drawArraysInstanced(gl.TRIANGLE_STRIP,0,(segments+1)*2,small?190:320);
        gl.uniform1i(knot.layer,2);
        if(pass!==1&&pass!==4)gl.drawArraysInstanced(gl.TRIANGLE_STRIP,0,16,small?3400:8300);
        gl.depthMask(true);
        gl.disable(gl.BLEND);
        gl.disable(gl.DEPTH_TEST);
        gl.blendFunc(gl.ONE,gl.ZERO);
        const divider=pass===3?split:pass===1||pass===4?1:0;
        if(divider<1){
            down.use();
            gl.uniform1i(down.source,0);
            for(let i=1;i<targets.length;i++){
                const t=targets[i];
                gl.bindFramebuffer(gl.FRAMEBUFFER,t.fb);
                gl.viewport(0,0,t.w,t.h);
                gl.bindTexture(gl.TEXTURE_2D,targets[i-1].tex);
                gl.uniform1i(down.extract,i===1);
                gl.drawArrays(gl.TRIANGLES,0,3);
            }
        }
        gl.bindFramebuffer(gl.FRAMEBUFFER,null);
        gl.viewport(0,0,w,h);
        finish.use();
        gl.uniform1f(finish.energy,energy);
        gl.uniform1f(finish.split,divider);
        const lastBuffer=divider<1?targets.length-1:0;
        targets.forEach((target,i)=>{
            // An isolated pass may be the first draw after a resize. Leave
            // the glow buffers unbound until they contain a frame.
            if(i<=lastBuffer){
                gl.activeTexture(gl.TEXTURE0+i);
                gl.bindTexture(gl.TEXTURE_2D,target.tex);
            }
            gl.uniform1i(finish[target.name],Math.min(i,lastBuffer));
        });
        gl.drawArrays(gl.TRIANGLES,0,3);
        for(let i=lastBuffer;i>=0;i--){
            gl.activeTexture(gl.TEXTURE0+i);
            gl.bindTexture(gl.TEXTURE_2D,null);
        }
        gl.useProgram(null);
        gl.clearColor(0,0,0,0);
    };
    draw.dispose = ()=>resources.splice(0).forEach(release=>release());
    return draw;
}
