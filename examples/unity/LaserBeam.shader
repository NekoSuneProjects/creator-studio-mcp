// A soft light beam for lasers and stage lights. Put it on a tube or cone. The beam runs along the V of the UVs.
Shader "Creator Studio/Laser Beam"
{
    Properties
    {
        [HDR] _Color ("Colour", Color) = (3, 0.3, 2.5, 1)
        _Soft ("Soft edge", Range(0.5, 8)) = 2.5
        _Fade ("Fade along the beam", Range(0, 6)) = 1
        _Smoke ("Smoke", Range(0, 1)) = 0.3
        _SmokeSpeed ("Smoke speed", Range(0, 5)) = 0.6
        [Toggle] _UseAudio ("Follow AudioLink", Float) = 0
        [Enum(Bass, 0, Low Mid, 1, High Mid, 2, Treble, 3)] _Band ("Part of the music", Float) = 0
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
            #pragma target 3.5
            #pragma multi_compile_instancing
            #pragma multi_compile_fog
            #include "UnityCG.cginc"
            Texture2D<float4> _AudioTexture; float4 _AudioTexture_TexelSize;
            half4 _Color; half _Soft, _Fade, _Smoke, _SmokeSpeed, _UseAudio, _Band;
            // The UNITY_..._ID and STEREO lines make it show in both eyes in VR.
            struct appdata { float4 vertex : POSITION; float3 normal : NORMAL; float2 uv : TEXCOORD0; UNITY_VERTEX_INPUT_INSTANCE_ID };
            struct v2f { float4 pos : SV_POSITION; float2 uv : TEXCOORD0; float3 normal : TEXCOORD1; float3 view : TEXCOORD2; UNITY_FOG_COORDS(3) UNITY_VERTEX_OUTPUT_STEREO };
            v2f vert(appdata v)
            {
                v2f o; UNITY_SETUP_INSTANCE_ID(v); UNITY_INITIALIZE_OUTPUT(v2f, o); UNITY_INITIALIZE_VERTEX_OUTPUT_STEREO(o);
                o.pos = UnityObjectToClipPos(v.vertex); o.uv = v.uv; o.normal = UnityObjectToWorldNormal(v.normal); o.view = WorldSpaceViewDir(v.vertex);
                UNITY_TRANSFER_FOG(o, o.pos); return o;
            }
            half4 frag(v2f i) : SV_Target
            {
                UNITY_SETUP_STEREO_EYE_INDEX_POST_VERTEX(i);
                half middle = pow(abs(dot(normalize(i.normal), normalize(i.view))), _Soft);
                half along = pow(saturate(1 - i.uv.y), _Fade);
                half smoke = 1 - _Smoke * (0.5 + 0.5 * sin(i.uv.y * 23 - _Time.y * _SmokeSpeed * 6 + sin(i.uv.x * 12.5664) * 2));
                half music = _UseAudio < 0.5 || _AudioTexture_TexelSize.z < 17 ? 1 : 0.1 + 0.9 * saturate(_AudioTexture[uint2(0, (uint)_Band)].r);
                half4 c = half4(_Color.rgb * middle * along * smoke * music, 1);
                UNITY_APPLY_FOG_COLOR(i.fogCoord, c, half4(0, 0, 0, 0)); return c;
            }
            ENDCG
        }
    }
}
