// Screen effects inside a ball: shake, colour split, pixels, waves, tint and dark edges. PC only.
// Put it on a sphere. Only people inside the range see it, and it fades at the edge. Mirrors and cameras skip it unless you turn them on.
Shader "Creator Studio/Screen FX"
{
    Properties
    {
        _Power ("Power, animate this", Range(0, 1)) = 0
        _Range ("Range in metres", Range(0.5, 100)) = 10
        [Header(Effects)]
        _Shake ("Shake", Range(0, 1)) = 0
        _Split ("Colour split", Range(0, 1)) = 0
        _Waves ("Waves", Range(0, 1)) = 0
        _Pixels ("Pixels", Range(0, 1)) = 0
        _Zoom ("Zoom", Range(0, 1)) = 0
        _Grey ("Black and white", Range(0, 1)) = 0
        _Dark ("Dark edges", Range(0, 1)) = 0
        _Tint ("Tint, alpha is strength", Color) = (1, 0.2, 0.8, 0)
        [Header(Where)]
        [Toggle] _InMirror ("Show in mirrors", Float) = 0
        [Toggle] _InCamera ("Show in cameras", Float) = 1
    }
    SubShader
    {
        Tags { "Queue" = "Overlay-10" "RenderType" = "Transparent" "IgnoreProjector" = "True" "ForceNoShadowCasting" = "True" "VRCFallback" = "Hidden" }
        // A name means the screen is copied once for all of them, not once for each object.
        GrabPass { "_CreatorStudioScreen" }
        Cull Front ZTest Always ZWrite Off
        Pass
        {
            CGPROGRAM
            #pragma vertex vert
            #pragma fragment frag
            #pragma target 3.5
            #pragma multi_compile_instancing
            #include "UnityCG.cginc"
            UNITY_DECLARE_SCREENSPACE_TEXTURE(_CreatorStudioScreen);
            float _VRChatMirrorMode, _VRChatCameraMode;
            half _Power, _Shake, _Split, _Waves, _Pixels, _Zoom, _Grey, _Dark, _InMirror, _InCamera; float _Range; half4 _Tint;
            struct appdata { float4 vertex : POSITION; UNITY_VERTEX_INPUT_INSTANCE_ID };
            struct v2f { float4 pos : SV_POSITION; float4 grab : TEXCOORD0; nointerpolation half power : TEXCOORD1; UNITY_VERTEX_OUTPUT_STEREO };
            v2f vert(appdata v)
            {
                v2f o; UNITY_SETUP_INSTANCE_ID(v); UNITY_INITIALIZE_OUTPUT(v2f, o); UNITY_INITIALIZE_VERTEX_OUTPUT_STEREO(o);
                float3 middle = unity_ObjectToWorld._m03_m13_m23;
                #if defined(USING_STEREO_MATRICES)
                float3 head = (unity_StereoWorldSpaceCameraPos[0] + unity_StereoWorldSpaceCameraPos[1]) * 0.5;
                #else
                float3 head = _WorldSpaceCameraPos;
                #endif
                o.power = _Power * saturate((_Range - distance(head, middle)) / (_Range * 0.25));
                if ((_VRChatMirrorMode > 0 && _InMirror < 0.5) || (_VRChatCameraMode > 0 && _InCamera < 0.5)) o.power = 0;
                // Nothing to show: throw the ball away, so it costs almost nothing.
                o.pos = o.power <= 0 ? float4(2, 2, 2, 1) : UnityObjectToClipPos(v.vertex); o.grab = ComputeGrabScreenPos(o.pos); return o;
            }
            half3 Screen(float2 uv) { return UNITY_SAMPLE_SCREENSPACE_TEXTURE(_CreatorStudioScreen, uv).rgb; }
            half4 frag(v2f i) : SV_Target
            {
                UNITY_SETUP_STEREO_EYE_INDEX_POST_VERTEX(i);
                float2 uv = i.grab.xy / i.grab.w; float2 middle = 0.5; half p = i.power;
                #if defined(UNITY_SINGLE_PASS_STEREO)
                middle.x = unity_StereoEyeIndex * 0.5 + 0.25;
                #endif
                float t = _Time.y; float2 shift = 0;
                shift += float2(sin(t * 47), cos(t * 39)) * _Shake * p * 0.02; shift.x += sin(uv.y * 40 + t * 6) * _Waves * p * 0.01;
                uv = lerp(uv, middle, _Zoom * p * 0.5) + shift;
                float cells = lerp(900, 60, _Pixels * p); if (_Pixels * p > 0.01) { float2 grid = float2(cells * _ScreenParams.x / _ScreenParams.y, cells); uv = (floor(uv * grid) + 0.5) / grid; }
                #if defined(UNITY_SINGLE_PASS_STEREO)
                uv.x = clamp(uv.x, unity_StereoEyeIndex * 0.5 + 0.001, unity_StereoEyeIndex * 0.5 + 0.499);
                #endif
                float2 out_ = (uv - middle) * _Split * p * 0.06;
                half3 c = half3(Screen(uv + out_).r, Screen(uv).g, Screen(uv - out_).b);
                c = lerp(c, dot(c, half3(0.3, 0.59, 0.11)), _Grey * p); c = lerp(c, c * 0.4 + _Tint.rgb * 0.6, _Tint.a * p);
                float2 edge = i.grab.xy / i.grab.w - middle;
                #if defined(UNITY_SINGLE_PASS_STEREO)
                edge.x *= 2;
                #endif
                c *= 1 - _Dark * p * smoothstep(0.25, 0.75, length(edge)); return half4(c, 1);
            }
            ENDCG
        }
    }
}
