// Additive glow for particles and rings. It draws its own shape, so it needs no picture. Particle colour and fade work.
Shader "Creator Studio/Glow Particle"
{
    Properties
    {
        [HDR] _Color ("Colour", Color) = (2, 1, 3, 1)
        [Enum(Dot, 0, Ring, 1, Solid, 2)] _Shape ("Shape", Float) = 0
        _Width ("Ring width", Range(0.02, 0.5)) = 0.12
    }
    SubShader
    {
        Tags { "Queue" = "Transparent" "RenderType" = "Transparent" "IgnoreProjector" = "True" "VRCFallback" = "Hidden" }
        Blend One One ZWrite Off Cull Off
        Pass
        {
            CGPROGRAM
            #pragma vertex vert
            #pragma fragment frag
            #pragma multi_compile_instancing
            #include "UnityCG.cginc"
            half4 _Color; half _Shape, _Width;
            struct appdata { float4 vertex : POSITION; half4 color : COLOR; float2 uv : TEXCOORD0; UNITY_VERTEX_INPUT_INSTANCE_ID };
            struct v2f { float4 pos : SV_POSITION; half4 color : COLOR; float2 uv : TEXCOORD0; UNITY_VERTEX_OUTPUT_STEREO };
            v2f vert(appdata v) { v2f o; UNITY_SETUP_INSTANCE_ID(v); UNITY_INITIALIZE_OUTPUT(v2f, o); UNITY_INITIALIZE_VERTEX_OUTPUT_STEREO(o); o.pos = UnityObjectToClipPos(v.vertex); o.color = v.color; o.uv = v.uv * 2 - 1; return o; }
            half4 frag(v2f i) : SV_Target
            {
                half d = length(i.uv), dotted = pow(saturate(1 - d), 2.5) * 1.6, ring = pow(saturate(1 - abs(d - 0.8) / _Width), 2);
                half a = _Shape < 0.5 ? dotted : _Shape < 1.5 ? ring : 1;
                return half4(_Color.rgb * i.color.rgb * a * i.color.a, 1);
            }
            ENDCG
        }
    }
}
