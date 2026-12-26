using System.IO;
using UnityEditor;
using UnityEditor.Animations;
using UnityEngine;
using UnityEngine.Rendering;

/// <summary>Tools > Creator Studio > Make charge and laser. It builds a charge, a flash and a beam from layers of particles, one clip, and a "Fire" trigger.
/// The beam points along the blue arrow (forward). Everything goes in a new folder.</summary>
public static class VfxBuilder
{
    [MenuItem("Tools/Creator Studio/Make charge and laser")]
    private static void Run() { Selection.activeObject = AssetDatabase.LoadAssetAtPath<Object>(Build("Assets", new Color(0.8f, 0.15f, 1f), 2.5f, 3f, 20f)); }

    public static string Build(string where, Color colour, float charge, float fire, float length)
    {
        string dir = AssetDatabase.GenerateUniqueAssetPath(where + "/Charge_Laser"); AssetDatabase.CreateFolder(where, Path.GetFileName(dir));
        Color hot = Color.Lerp(colour, Color.white, 0.6f) * 3, deep = colour * 2; hot.a = deep.a = 1;
        Material Mat(string name, string shader, Color c, float shape) { var m = new Material(Shader.Find("Creator Studio/" + shader)) { name = name }; m.SetColor("_Color", c); if (shader == "Glow Particle") m.SetFloat("_Shape", shape); AssetDatabase.CreateAsset(m, $"{dir}/{name}.mat"); return m; }
        Material dot = Mat("Dot", "Glow Particle", hot, 0), spark = Mat("Spark", "Glow Particle", deep, 0), ring = Mat("Ring", "Glow Particle", deep, 1), beam = Mat("Beam", "Laser Beam", deep, 0), core = Mat("BeamCore", "Laser Beam", hot, 0);
        beam.SetFloat("_Fade", 0.4f); core.SetFloat("_Fade", 0.2f); core.SetFloat("_Smoke", 0); core.SetFloat("_Soft", 1);

        var root = new GameObject("Charge_Laser"); Transform Group(string n) { var g = new GameObject(n).transform; g.SetParent(root.transform, false); return g; }
        Transform c1 = Group("Charge"), f1 = Group("Flash"), b1 = Group("Beam"), r1 = Group("Beam_FX");

        // 1. Charge: a core that grows, light pulled in, rings that close in, small trails that wander.
        var p = Ps(c1, "Core", dot, 1, charge, 0, 1.6f, 1); Size(p, 0.1f, 1f);
        p = Ps(c1, "Pull_In", spark, 60, 0.6f, 45, 0.12f, 0); Ball(p, 1.6f); p.GetComponent<ParticleSystemRenderer>().renderMode = ParticleSystemRenderMode.Stretch; p.GetComponent<ParticleSystemRenderer>().lengthScale = 4; var m1 = p.main; m1.startSpeed = -2.6f; Fade(p, true);
        p = Ps(c1, "Closing_Rings", ring, 8, 0.9f, 4, 3f, 0); Size(p, 1f, 0.1f); Fade(p, true);
        p = Ps(c1, "Turning_Ring", ring, 3, 1.2f, 2, 2.2f, 0); p.GetComponent<ParticleSystemRenderer>().alignment = ParticleSystemRenderSpace.Local; Turn(p); Fade(p, true);
        p = Ps(c1, "Wander", spark, 14, 0.9f, 12, 0.07f, 0); Ball(p, 0.7f); var n1 = p.noise; n1.enabled = true; n1.strength = 1.4f; n1.frequency = 1.5f; var tr = p.trails; tr.enabled = true; tr.lifetime = 0.35f; tr.widthOverTrail = 0.5f; p.GetComponent<ParticleSystemRenderer>().trailMaterial = spark;
        // 2. Flash: one bright pop and two waves going out.
        p = Ps(f1, "Pop", dot, 1, 0.25f, 0, 6f, 1); Fade(p, false);
        p = Ps(f1, "Wave", ring, 2, 0.6f, 0, 7f, 2); Size(p, 0.1f, 1f); Fade(p, false);
        // 3. Beam: a wide soft tube and a thin bright one. The clip makes them grow.
        Tube(b1, "Soft", beam, 0.9f); Tube(b1, "Core", core, 0.3f);
        // 4. On the beam: rings that race along it, and sparks.
        p = Ps(r1, "Racing_Rings", ring, 24, 0.7f, 14, 2.2f, 0); p.GetComponent<ParticleSystemRenderer>().alignment = ParticleSystemRenderSpace.Local; var m2 = p.main; m2.startSpeed = length / 0.7f; Line(p); Fade(p, false);
        p = Ps(r1, "Sparks", spark, 60, 0.5f, 70, 0.1f, 0); Line(p); var s2 = p.shape; s2.radius = 0.5f; var m3 = p.main; m3.startSpeed = length / 0.6f; var pr = p.GetComponent<ParticleSystemRenderer>(); pr.renderMode = ParticleSystemRenderMode.Stretch; pr.lengthScale = 10; Fade(p, false);
        p = Ps(r1, "Muzzle", dot, 4, 0.2f, 16, 2.4f, 0); Fade(p, false);

        var clip = new AnimationClip { name = "Charge_and_Fire" }; float end = charge + fire;
        void On(string path, float from, float to) => clip.SetCurve(path, typeof(GameObject), "m_IsActive", new AnimationCurve(Step(0, from <= 0 ? 1 : 0), Step(from, 1), Step(to, 0), Step(end + 0.7f, 0)));
        On("Charge", 0, charge); On("Flash", charge, charge + 0.7f); On("Beam", charge, end + 0.25f); On("Beam_FX", charge, end);
        foreach (string axis in new[] { "x", "y" }) clip.SetCurve("Beam", typeof(Transform), "localScale." + axis, new AnimationCurve(new Keyframe(0, 0), new Keyframe(charge, 0), new Keyframe(charge + 0.12f, 1.25f), new Keyframe(charge + 0.3f, 1), new Keyframe(end, 1), new Keyframe(end + 0.25f, 0)));
        clip.SetCurve("Beam", typeof(Transform), "localScale.z", new AnimationCurve(new Keyframe(0, 0), new Keyframe(charge, 0), new Keyframe(charge + 0.12f, length), new Keyframe(end + 0.25f, length)));
        AssetDatabase.CreateAsset(clip, $"{dir}/Charge_and_Fire.anim");
        var ctrl = AnimatorController.CreateAnimatorControllerAtPath($"{dir}/Charge_Laser.controller"); ctrl.AddParameter("Fire", AnimatorControllerParameterType.Trigger); var sm = ctrl.layers[0].stateMachine;
        var idle = sm.AddState("Off"); var go = sm.AddState("Charge_and_Fire"); go.motion = clip; sm.defaultState = idle;
        var a = idle.AddTransition(go); a.hasExitTime = false; a.duration = 0; a.AddCondition(AnimatorConditionMode.If, 0, "Fire"); var z = go.AddTransition(idle); z.hasExitTime = true; z.exitTime = 1; z.duration = 0;
        foreach (Transform t in root.transform) t.gameObject.SetActive(false);
        root.AddComponent<Animator>().runtimeAnimatorController = ctrl;
        string path2 = $"{dir}/Charge_Laser.prefab"; PrefabUtility.SaveAsPrefabAsset(root, path2); Object.DestroyImmediate(root); AssetDatabase.SaveAssets(); return path2;
    }
    private static Keyframe Step(float t, float v) => new Keyframe(t, v, float.PositiveInfinity, float.PositiveInfinity);
    private static ParticleSystem Ps(Transform parent, string name, Material mat, int most, float life, float rate, float size, int burst)
    {
        var g = new GameObject(name); g.transform.SetParent(parent, false); var p = g.AddComponent<ParticleSystem>(); p.Stop(true, ParticleSystemStopBehavior.StopEmittingAndClear);
        // Set "most" to what is really needed. The default of 1000 wastes memory and hurts the avatar rank.
        var m = p.main; m.maxParticles = most; m.startLifetime = life; m.startSize = size; m.startSpeed = 0; m.loop = rate > 0; m.duration = Mathf.Max(1, life); m.simulationSpace = ParticleSystemSimulationSpace.Local; m.scalingMode = ParticleSystemScalingMode.Hierarchy;
        var e = p.emission; e.rateOverTime = rate; if (burst > 0) e.SetBursts(new[] { new ParticleSystem.Burst(0, (short)1, burst, 0.15f) }); var s = p.shape; s.enabled = false;
        var r = g.GetComponent<ParticleSystemRenderer>(); r.sharedMaterial = mat; r.shadowCastingMode = ShadowCastingMode.Off; r.receiveShadows = false; r.maxParticleSize = 5; return p;
    }
    private static void Ball(ParticleSystem p, float r) { var s = p.shape; s.enabled = true; s.shapeType = ParticleSystemShapeType.Sphere; s.radius = r; s.radiusThickness = 0.3f; }
    private static void Line(ParticleSystem p) { var s = p.shape; s.enabled = true; s.shapeType = ParticleSystemShapeType.Cone; s.angle = 0; s.radius = 0.001f; }
    private static void Size(ParticleSystem p, float from, float to) { var s = p.sizeOverLifetime; s.enabled = true; s.size = new ParticleSystem.MinMaxCurve(1, AnimationCurve.EaseInOut(0, from, 1, to)); }
    private static void Turn(ParticleSystem p) { var m = p.main; m.startRotation3D = true; m.startRotationX = new ParticleSystem.MinMaxCurve(-1.2f, 1.2f); m.startRotationY = new ParticleSystem.MinMaxCurve(-1.2f, 1.2f); var r = p.rotationOverLifetime; r.enabled = true; r.separateAxes = true; r.x = 2; r.y = 3; r.z = 0; }
    private static void Fade(ParticleSystem p, bool fadeIn) { var c = p.colorOverLifetime; c.enabled = true; var g = new Gradient(); g.SetKeys(new[] { new GradientColorKey(Color.white, 0), new GradientColorKey(Color.white, 1) }, new[] { new GradientAlphaKey(fadeIn ? 0 : 1, 0), new GradientAlphaKey(1, 0.4f), new GradientAlphaKey(0, 1) }); c.color = g; }
    private static void Tube(Transform parent, string name, Material mat, float width)
    {
        // Unity's cylinder is 2 long and points up. Lay it down, so it starts at 0 and is 1 long.
        var g = GameObject.CreatePrimitive(PrimitiveType.Cylinder); g.name = name; Object.DestroyImmediate(g.GetComponent<Collider>()); g.transform.SetParent(parent, false);
        g.transform.localRotation = Quaternion.Euler(90, 0, 0); g.transform.localPosition = new Vector3(0, 0, 0.5f); g.transform.localScale = new Vector3(width, 0.5f, width); var r = g.GetComponent<Renderer>(); r.sharedMaterial = mat; r.shadowCastingMode = ShadowCastingMode.Off; r.receiveShadows = false;
    }
}
