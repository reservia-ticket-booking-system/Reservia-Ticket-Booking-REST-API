import {
  AdditiveBlending,
  Color,
  DoubleSide,
  FrontSide,
  ShaderMaterial,
  type Side,
} from "three";

const vertexShader = `
  varying vec2 place;
  varying vec3 facing;
  varying vec3 toEye;

  void main() {
    place = uv;
    facing = normalMatrix * normal;
    vec4 seen = modelViewMatrix * vec4(position, 1.0);
    toEye = -seen.xyz;
    gl_Position = projectionMatrix * seen;
  }
`;

const beam = `
  float edge = pow(abs(dot(normalize(facing), normalize(toEye))), 2.2);
  float light = edge * pow(place.y, 1.5);
`;

const glow = `
  float light = pow(max(1.0 - length(place - 0.5) * 2.0, 0.0), 2.0);
`;

function softLight(shape: string, colour: Color, side: Side = FrontSide) {
  return new ShaderMaterial({
    uniforms: { colour: { value: colour }, strength: { value: 0 } },
    vertexShader,
    fragmentShader: `
      uniform vec3 colour;
      uniform float strength;
      varying vec2 place;
      varying vec3 facing;
      varying vec3 toEye;

      void main() {
        ${shape}
        gl_FragColor = vec4(colour * light * strength, 1.0);
        #include <colorspace_fragment>
      }
    `,
    blending: AdditiveBlending,
    depthWrite: false,
    transparent: true,
    side,
  });
}

export const beamLight = (colour: Color) => softLight(beam, colour, DoubleSide);
export const glowLight = (colour: Color) => softLight(glow, colour);
