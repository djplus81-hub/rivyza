// Upload one decoded frame, then compose pre-multiplied RGB and alpha on the GPU.
// The clip packs RGB into the left half and alpha grayscale into the right half.
export function createGiftAtlasRenderer(canvas,width,height){
  canvas.width=width;canvas.height=height;
  const gl=canvas.getContext('webgl',{alpha:true,premultipliedAlpha:true,antialias:false,preserveDrawingBuffer:true});
  if(!gl)throw Error('WebGL unavailable');
  const compile=(type,source)=>{const sh=gl.createShader(type);gl.shaderSource(sh,source);gl.compileShader(sh);if(!gl.getShaderParameter(sh,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(sh));return sh;};
  const vert=compile(gl.VERTEX_SHADER,'attribute vec2 p; varying vec2 uv; void main(){gl_Position=vec4(p,0.,1.);uv=(p+1.)*.5;}');
  const frag=compile(gl.FRAGMENT_SHADER,'precision mediump float; varying vec2 uv; uniform sampler2D atlasTex; uniform float halfTexel; void main(){float x=clamp(uv.x*.5,halfTexel,.5-halfTexel);vec3 rgb=texture2D(atlasTex,vec2(x,uv.y)).rgb;float a=texture2D(atlasTex,vec2(x+.5,uv.y)).r;gl_FragColor=vec4(min(rgb,vec3(a)),a);}');
  const program=gl.createProgram();gl.attachShader(program,vert);gl.attachShader(program,frag);gl.linkProgram(program);
  if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program));
  gl.useProgram(program);gl.viewport(0,0,width,height);
  const buffer=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,buffer);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,1,-1,-1,1,1,1]),gl.STATIC_DRAW);
  const position=gl.getAttribLocation(program,'p');gl.enableVertexAttribArray(position);gl.vertexAttribPointer(position,2,gl.FLOAT,false,0,0);
  const texture=gl.createTexture();gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,texture);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
  gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,true);
  gl.uniform1i(gl.getUniformLocation(program,'atlasTex'),0);gl.uniform1f(gl.getUniformLocation(program,'halfTexel'),.5/(width*2));
  let checked=false;
  function draw(video){
    if(gl.isContextLost())throw Error('WebGL context lost');
    gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,video);
    gl.drawArrays(gl.TRIANGLE_STRIP,0,4);
    if(!checked){checked=true;if(gl.getError()!==gl.NO_ERROR)throw Error('WebGL video upload failed');}
  }
  function dispose(){try{gl.deleteTexture(texture);gl.deleteBuffer(buffer);gl.deleteProgram(program);gl.deleteShader(vert);gl.deleteShader(frag);}catch{}}
  return {draw,dispose};
}
