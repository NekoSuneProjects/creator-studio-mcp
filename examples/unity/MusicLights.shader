// Lights that follow the music, for floors, walls and screens. Needs AudioLink in the world. Without it, a slow calm wave plays.
Shader "Creator Studio/Music Lights"
{
    Properties
    {
        [Enum(Bars, 0, Floor tiles, 1, Rings, 2)] _Kind ("Kind", Float) = 0
        [HDR] _Low ("Colour for bass", Color) = (1.2, 0.1, 2, 1)
        [HDR] _High ("Colour for treble", Color) = (0.1, 1.2, 2, 1)
        _Back ("Colour behind", Color) = (0.01, 0.01, 0.02, 1)
        _Count ("How many", Range(4, 64)) = 24
        _Gap ("Gap", Range(0, 0.5)) = 0.12
        _Power ("Brightness", Range(0, 3)) = 1
    }
    SubShader
    {
        Tags { "RenderType" = "Opaque" "VRCFallback" = "Unlit" }
        Pass
        {
            CGPROGRAM
            #pragma target 3.5
            #pragma vertex vert
            #pragma fragment frag
            #pragma multi_compile_instancing
            #pragma multi_compile_fog
            #include "UnityCG.cginc"
            Texture2D<float4> _AudioTexture; float4 _AudioTexture_TexelSize;
            half4 _Low, _High, _Back; float _Kind, _Count, _Gap, _Power;
            struct appdata { float4 vertex : POSITION; float2 uv : TEXCOORD0; UNITY_VERTEX_INPUT_INSTANCE_ID };
            struct v2f { float4 pos : SV_POSITION; float2 uv : TEXCOORD0; UNITY_FOG_COORDS(1) UNITY_VERTEX_OUTPUT_STEREO };
            v2f vert(appdata v) { v2f o; UNITY_SETUP_INSTANCE_ID(v); UNITY_INITIALIZE_OUTPUT(v2f, o); UNITY_INITIALIZE_VERTEX_OUTPUT_STEREO(o); o.pos = UnityObjectToClipPos(v.vertex); o.uv = v.uv; UNITY_TRANSFER_FOG(o, o.pos); return o; }

            bool HasMusic() { return _AudioTexture_TexelSize.z > 16; }
            // How loud a band is (0 bass to 3 treble), up to 127 steps ago. Old steps make waves that travel.
            float Band(uint band, float ago) { return HasMusic() ? saturate(_AudioTexture[uint2((uint)clamp(ago, 0, 127), band)].r) : 0.35 + 0.25 * sin(_Time.y * 0.8 - ago * 0.06 + band); }
            // One note from low (0) to high (1). AudioLink keeps 240 of them in two rows.
            float Note(float x) { uint n = (uint)(saturate(x) * 239); return HasMusic() ? saturate(_AudioTexture[uint2(n % 128, 4 + n / 128)].b) : 0.35 + 0.25 * sin(_Time.y * 0.8 + x * 9); }
            // Soft edges that stay smooth far away.
            float Inside(float x) { float w = max(fwidth(x), 0.001), d = abs(frac(x) - 0.5); return 1 - smoothstep(0.5 - _Gap * 0.5 - w, 0.5 - _Gap * 0.5 + w, d); }

            half4 frag(v2f i) : SV_Target
            {
                UNITY_SETUP_STEREO_EYE_INDEX_POST_VERTEX(i);
                float2 uv = i.uv; float light = 0, mixed = uv.x, n = floor(_Count);
                if (_Kind < 0.5)
                {
                    float bar = (floor(uv.x * n) + 0.5) / n; mixed = bar;
                    light = Inside(uv.x * n) * step(uv.y, max(Note(bar), 0.02)) * (0.5 + 0.5 * uv.y) * Inside(uv.y * n * 0.5);
                }
                else if (_Kind < 1.5)
                {
                    float2 cell = floor(uv * n), at = (cell + 0.5) / n - 0.5; float seed = frac(sin(dot(cell, float2(12.9898, 78.233))) * 43758.5453); uint band = (uint)(seed * 4); mixed = band / 3.0;
                    light = Inside(uv.x * n) * Inside(uv.y * n) * (0.06 + 0.94 * Band(band, length(at) * 60));
                }
                else
                {
                    float d = length(uv - 0.5) * 2; mixed = saturate(d);
                    light = Inside(d * n * 0.5) * Band(d < 0.5 ? 0 : 2, d * 90) * (1 - smoothstep(0.95, 1, d));
                }
                half4 c = half4(_Back.rgb + lerp(_Low.rgb, _High.rgb, mixed) * light * _Power, 1);
                UNITY_APPLY_FOG(i.fogCoord, c); return c;
            }
            ENDCG
        }
    }
    FallBack "Unlit/Color"
}
