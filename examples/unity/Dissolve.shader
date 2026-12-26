// Makes an object appear or melt away with a glowing edge. Animate "Gone" from 0 to 1.
Shader "Creator Studio/Dissolve"
{
    Properties
    {
        _Color ("Colour", Color) = (0.3, 0.3, 0.35, 1)
        _MainTex ("Texture", 2D) = "white" {}
        _Metallic ("Metal", Range(0, 1)) = 0.8
        _Glossiness ("Smooth", Range(0, 1)) = 0.6
        _Gone ("Gone", Range(0, 1)) = 0
        _Size ("Pattern size", Range(1, 60)) = 18
        _Edge ("Edge width", Range(0, 0.2)) = 0.05
        [HDR] _EdgeColor ("Edge glow", Color) = (4, 0.4, 3, 1)
    }
    SubShader
    {
        Tags { "RenderType" = "TransparentCutout" "Queue" = "AlphaTest" "VRCFallback" = "Standard" }
        Cull Off
        CGPROGRAM
        #pragma surface surf Standard fullforwardshadows addshadow vertex:vert
        #pragma target 3.5
        #pragma multi_compile_instancing
        sampler2D _MainTex; half4 _Color, _EdgeColor; half _Metallic, _Glossiness, _Gone, _Size, _Edge;
        struct Input { float2 uv_MainTex; float3 objectPos; };
        void vert(inout appdata_full v, out Input o) { UNITY_INITIALIZE_OUTPUT(Input, o); o.objectPos = v.vertex.xyz; }
        float Hash(float3 p) { p = frac(p * 0.3183099 + 0.1); p *= 17; return frac(p.x * p.y * p.z * (p.x + p.y + p.z)); }
        float Noise(float3 x)
        {
            float3 i = floor(x), f = frac(x); f = f * f * (3 - 2 * f);
            return lerp(lerp(lerp(Hash(i), Hash(i + float3(1,0,0)), f.x), lerp(Hash(i + float3(0,1,0)), Hash(i + float3(1,1,0)), f.x), f.y),
                        lerp(lerp(Hash(i + float3(0,0,1)), Hash(i + float3(1,0,1)), f.x), lerp(Hash(i + float3(0,1,1)), Hash(i + 1), f.x), f.y), f.z);
        }
        void surf(Input i, inout SurfaceOutputStandard o)
        {
            float left = Noise(i.objectPos * _Size) - _Gone * 1.02;
            clip(_Gone > 0 ? left : 1);
            half4 c = tex2D(_MainTex, i.uv_MainTex) * _Color;
            o.Albedo = c.rgb; o.Metallic = _Metallic; o.Smoothness = _Glossiness;
            o.Emission = _Gone > 0 ? _EdgeColor.rgb * (1 - smoothstep(0, _Edge + 0.0001, left)) : 0;
        }
        ENDCG
    }
    FallBack "Transparent/Cutout/Diffuse"
}
