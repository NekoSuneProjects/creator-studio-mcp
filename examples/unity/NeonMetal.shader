// Metal with glowing lines that can move, pulse, and follow AudioLink music. For VRChat worlds and PC avatars.
Shader "Creator Studio/Neon Metal"
{
    Properties
    {
        _Color ("Colour", Color) = (0.2, 0.2, 0.25, 1)
        _MainTex ("Texture", 2D) = "white" {}
        [Normal] _BumpMap ("Normal map", 2D) = "bump" {}
        _Metallic ("Metal", Range(0, 1)) = 1
        _Glossiness ("Smooth", Range(0, 1)) = 0.65
        [Header(Glow)]
        [HDR] _EmissionColor ("Glow colour", Color) = (0, 0, 0, 1)
        _EmissionMap ("Glow mask", 2D) = "white" {}
        _RimPower ("Edge glow, 0 is off", Range(0, 2)) = 0
        _PulseSpeed ("Pulse speed", Range(0, 3)) = 0
        _LineCount ("Moving lines per metre, 0 is off", Range(0, 20)) = 0
        _LineSpeed ("Line speed", Range(-5, 5)) = 1
        [Header(Music)]
        [Toggle] _UseAudio ("Follow AudioLink", Float) = 0
        [Enum(Bass, 0, Low Mid, 1, High Mid, 2, Treble, 3)] _Band ("Part of the music", Float) = 0
    }
    SubShader
    {
        Tags { "RenderType" = "Opaque" "VRCFallback" = "Standard" }
        CGPROGRAM
        #pragma surface surf Standard fullforwardshadows addshadow vertex:vert
        #pragma target 3.5
        #pragma multi_compile_instancing

        sampler2D _MainTex, _BumpMap, _EmissionMap;
        // AudioLink puts the music in this texture. If the world has no AudioLink, it is tiny or missing.
        // Unity first reads a surface shader with an old compiler that doesn't know Texture2D, so hide it there.
        #ifndef SHADER_TARGET_SURFACE_ANALYSIS
        Texture2D<float4> _AudioTexture;
        #endif
        float4 _AudioTexture_TexelSize;
        half4 _Color, _EmissionColor; half _Metallic, _Glossiness, _RimPower, _PulseSpeed, _LineCount, _LineSpeed, _UseAudio, _Band;

        struct Input { float2 uv_MainTex; float2 uv_EmissionMap; float3 viewDir; float3 objectPos; };
        void vert(inout appdata_full v, out Input o) { UNITY_INITIALIZE_OUTPUT(Input, o); o.objectPos = v.vertex.xyz; }

        half Music()
        {
            if (_UseAudio < 0.5 || _AudioTexture_TexelSize.z < 17) return 1;
            #ifdef SHADER_TARGET_SURFACE_ANALYSIS
            return 1;
            #else
            return 0.15 + 0.85 * saturate(_AudioTexture[uint2(0, (uint)_Band)].r);
            #endif
        }
        void surf(Input i, inout SurfaceOutputStandard o)
        {
            half4 c = tex2D(_MainTex, i.uv_MainTex) * _Color;
            o.Albedo = c.rgb; o.Metallic = _Metallic; o.Smoothness = _Glossiness;
            o.Normal = UnpackNormal(tex2D(_BumpMap, i.uv_MainTex));
            half pulse = 0.65 + 0.35 * cos(_Time.y * _PulseSpeed * 6.2832);
            half lines = _LineCount > 0 ? smoothstep(0.75, 1, sin((i.objectPos.x * _LineCount - _Time.y * _LineSpeed) * 6.2832)) : 0;
            half rim = _RimPower * pow(1 - saturate(dot(normalize(i.viewDir), o.Normal)), 3);
            half amount = _LineCount > 0 ? 0.25 + lines : 1;
            o.Emission = _EmissionColor.rgb * (tex2D(_EmissionMap, i.uv_EmissionMap).rgb * amount + rim) * pulse * Music();
        }
        ENDCG
    }
    FallBack "Standard"
}
