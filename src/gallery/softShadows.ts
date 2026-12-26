import {MeshStandardMaterial, ShaderChunk} from 'three';

const emitterRadius = 0.32;

function disk(count: number, phase = 0) {
  const goldenAngle = Math.PI * (3 - Math.sqrt(5));
  return Array.from({length: count}, (_, index) => {
    const radius = Math.sqrt((index + 0.5) / count);
    const angle = index * goldenAngle + phase;
    return `vec2(${(radius * Math.cos(angle)).toFixed(6)}, ${(radius * Math.sin(angle)).toFixed(6)})`;
  }).join(',\n');
}

// Percentage-closer soft shadows for the gallery's finite-sized key light.
// Three's point shadow atlas stores radial depth, so a blocker search can
// estimate a penumbra that grows with the receiver/blocker separation.
export function softPointShadowChunk(source: string) {
  const pointFunction = source.indexOf('float getPointShadow(');
  const start = source.indexOf('#if defined( SHADOWMAP_TYPE_PCF )', pointFunction);
  // The bundled Three shader removes comments, so use the preprocessor branch
  // delimiter itself instead of depending on the source file's comment.
  const end = source.indexOf('#else', start);
  if (pointFunction < 0 || start < 0 || end < 0) return source;

  const searchCount = 16;
  const filterCount = 48;
  const receiverPlane = source.indexOf('vec3 lightToPosition = shadowCoord.xyz;', pointFunction);
  if (receiverPlane < 0) return source;
  const receiverEnd = source.indexOf('\n', receiverPlane);
  return source.slice(0, receiverEnd) + /* glsl */`
    // The radial depth of adjacent texels varies even on an unoccluded plane.
    // Estimate its orientation before any fragment-dependent branching.
    vec3 receiverNormal = cross(dFdx(lightToPosition), dFdy(lightToPosition));
    float receiverNormalLength = length(receiverNormal);
    receiverNormal = receiverNormalLength > 1e-10 ? receiverNormal / receiverNormalLength : vec3(0.0);
    float receiverPlaneOffset = dot(receiverNormal, lightToPosition);
  ` + source.slice(receiverEnd, start) + /* glsl */`
    #if defined( SHADOWMAP_TYPE_PCF ) && !defined( USE_REVERSED_DEPTH_BUFFER )
      const vec2 blockerDisk[${searchCount}] = vec2[${searchCount}]( ${disk(searchCount)} );
      const vec2 filterDisk[${filterCount}] = vec2[${filterCount}]( ${disk(filterCount, 0.7)} );
      vec3 tangent = normalize(cross(bd3D, abs(bd3D.y) < 0.95 ? vec3(0, 1, 0) : vec3(1, 0, 0)));
      vec3 bitangent = cross(bd3D, tangent);
      float lightRadius = ${emitterRadius.toFixed(2)};
      float searchRadius = min(0.20, lightRadius / max(lightToPositionLength, 0.1));
      float blockerGap = 0.0;
      float blockerCount = 0.0;
      float depthRange = shadowCameraFar - shadowCameraNear;
      // Include the centre sample so small contact shadows are not missed.
      float centreDepth = unpackRGBAToDepth(texture2D(shadowMap, cubeToUV(bd3D, texelSize.y)));
      float centreDistance = shadowCameraNear + centreDepth * depthRange;
      float blockerThreshold = lightToPositionLength - 0.018;
      if (centreDistance < blockerThreshold) {
        blockerGap = lightToPositionLength - centreDistance;
        blockerCount = 1.0;
      }
      for (int i = 0; i < ${searchCount}; i++) {
        vec2 sampleOffset = blockerDisk[i] * searchRadius;
        vec3 ray = normalize(bd3D + tangent * sampleOffset.x + bitangent * sampleOffset.y);
        float sampledDistance = shadowCameraNear + unpackRGBAToDepth(texture2D(shadowMap,
          cubeToUV(ray, texelSize.y))) * depthRange;
        float rayNormal = dot(receiverNormal, ray);
        float receiverDistance = abs(rayNormal) > 0.0001 ? receiverPlaneOffset / rayNormal : lightToPositionLength;
        receiverDistance = clamp(receiverDistance, 0.7 * lightToPositionLength, 1.3 * lightToPositionLength);
        if (sampledDistance < receiverDistance - 0.018) {
          blockerGap += receiverDistance - sampledDistance;
          blockerCount += 1.0;
        }
      }
      if (blockerCount > 0.0) {
        float gap = min(blockerGap / blockerCount, 0.85 * lightToPositionLength);
        float blockerDistance = max(lightToPositionLength - gap, 0.08);
        float penumbra = lightRadius * gap /
          (lightToPositionLength * blockerDistance);
        float radius = clamp(penumbra, 2.0 * texelSize.y, searchRadius);
        shadow = 0.0;
        for (int i = 0; i < ${filterCount}; i++) {
          vec2 sampleOffset = filterDisk[i] * radius;
          vec3 ray = normalize(bd3D + tangent * sampleOffset.x + bitangent * sampleOffset.y);
          float rayNormal = dot(receiverNormal, ray);
          float receiverDistance = abs(rayNormal) > 0.0001 ? receiverPlaneOffset / rayNormal : lightToPositionLength;
          receiverDistance = clamp(receiverDistance, 0.7 * lightToPositionLength, 1.3 * lightToPositionLength);
          float compareDepth = (receiverDistance - shadowCameraNear) / depthRange + shadowBias;
          shadow += texture2DCompare(shadowMap, cubeToUV(ray, texelSize.y), compareDepth);
        }
        shadow /= float(${filterCount});
      } else {
        shadow = texture2DCompare(shadowMap, cubeToUV(bd3D, texelSize.y), dp);
      }
    #elif defined( SHADOWMAP_TYPE_PCF ) || defined( SHADOWMAP_TYPE_PCF_SOFT ) || defined( SHADOWMAP_TYPE_VSM )
      ${source.slice(source.indexOf('\n', start), end)}
    ` + source.slice(end);
}

const shadowChunk = softPointShadowChunk(ShaderChunk.shadowmap_pars_fragment);

export function floorShadowChunk(source: string) {
  // The reference uses broad, diffuse window light in the outer room. Keep
  // the pedestal's dynamic shadow but gently suppress long rack shadows.
  return source.replace('float getPointShadow(', 'varying vec3 galleryWorldPosition;\nfloat getPointShadow(')
    .replace(/(float getPointShadow\([\s\S]*?return mix\( 1\.0, shadow, )shadowIntensity( \);)/,
      '$1shadowIntensity * mix(1.0, 0.18, smoothstep(1.15, 2.25, length(galleryWorldPosition.xz)))$2');
}

const floorChunk = floorShadowChunk(shadowChunk);

export function applySoftGalleryShadows(material: MeshStandardMaterial, outerRoomFill = false) {
  material.onBeforeCompile = shader => {
    shader.fragmentShader = shader.fragmentShader.replace('#include <shadowmap_pars_fragment>',
      outerRoomFill ? floorChunk : shadowChunk);
    if (outerRoomFill) {
      shader.vertexShader = 'varying vec3 galleryWorldPosition;\n' + shader.vertexShader;
      shader.vertexShader = shader.vertexShader.replace('#include <worldpos_vertex>',
        '#include <worldpos_vertex>\n#ifdef USE_SHADOWMAP\ngalleryWorldPosition = worldPosition.xyz;\n#endif');
    }
  };
  material.customProgramCacheKey = () => `gallery-soft-point-shadows-v1-${outerRoomFill}`;
}
