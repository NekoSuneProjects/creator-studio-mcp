using System.Collections.Generic;
using System.IO;
using System.Linq;
using UnityEditor;
using UnityEditor.Animations;
using UnityEngine;

/// <summary>Pick an FBX made with sockets, then Tools > Creator Studio > Set up 3D model.
/// It makes materials, a prefab, and clips where the parts come off, go back on, and spin. It writes to a new folder and changes nothing else.</summary>
public static class ModelSetup
{
    private static readonly string[] Spinners = { "Barrel", "Drum", "Gear", "Wheel", "Ring" };

    [MenuItem("Tools/Creator Studio/Set up 3D model", true)]
    private static bool CanRun() => Selection.activeObject is GameObject g && AssetDatabase.GetAssetPath(g).ToLowerInvariant().EndsWith(".fbx");

    [MenuItem("Tools/Creator Studio/Set up 3D model")]
    private static void Run()
    {
        string made = Build(AssetDatabase.GetAssetPath(Selection.activeObject), new Color(0.35f, 0.08f, 0.75f), new Color(2.2f, 0.7f, 4f));
        Selection.activeObject = AssetDatabase.LoadAssetAtPath<Object>(made);
        EditorUtility.DisplayDialog("Set up 3D model", "Done. The new prefab is here:\n" + made, "OK");
    }

    public static string Build(string fbx, Color paint, Color glow)
    {
        string name = Path.GetFileNameWithoutExtension(fbx);
        string folder = AssetDatabase.GenerateUniqueAssetPath($"{Path.GetDirectoryName(fbx).Replace('\\', '/')}/{name}_Setup");
        AssetDatabase.CreateFolder(Path.GetDirectoryName(folder).Replace('\\', '/'), Path.GetFileName(folder));
        var holder = new GameObject(name); var model = (GameObject)PrefabUtility.InstantiatePrefab(AssetDatabase.LoadAssetAtPath<GameObject>(fbx));
        model.transform.SetParent(holder.transform, false); model.name = "Model";

        // FBX files don't carry Unity shaders, so make one material for each name in the file.
        var mats = new Dictionary<string, Material>();
        foreach (var r in model.GetComponentsInChildren<Renderer>())
            r.sharedMaterials = r.sharedMaterials.Select(old =>
            {
                string key = old ? old.name : "Steel";
                if (mats.TryGetValue(key, out var m)) return m;
                m = new Material(Shader.Find("Creator Studio/Neon Metal")) { name = key, enableInstancing = true };
                if (key.Contains("Glow")) { m.color = Color.black; m.SetColor("_EmissionColor", glow); m.SetFloat("_PulseSpeed", 0.5f); }
                else if (key.Contains("Paint")) { m.color = paint; m.SetFloat("_Glossiness", 0.7f); m.SetColor("_EmissionColor", glow * 0.3f); m.SetTexture("_EmissionMap", Texture2D.blackTexture); m.SetFloat("_RimPower", 0.6f); }
                else m.color = new Color(0.55f, 0.56f, 0.6f);
                AssetDatabase.CreateAsset(m, $"{folder}/{key}.mat"); return mats[key] = m;
            }).ToArray();

        // Every part on a socket gets a way out: away from the middle of the model.
        var parts = model.GetComponentsInChildren<Transform>().Where(t => t.parent && t.parent.name.StartsWith("Socket_")).ToList();
        var all = Bounds(model); var off = new AnimationClip { name = "Parts_Off" }; var on = new AnimationClip { name = "Parts_On" }; var spin = new AnimationClip { name = "Spin" };
        for (int i = 0; i < parts.Count; i++)
        {
            Transform p = parts[i]; string path = AnimationUtility.CalculateTransformPath(p, holder.transform);
            Vector3 way = Bounds(p.gameObject).center - all.center; if (way.magnitude < 0.05f * all.size.magnitude) way = Vector3.down;
            Vector3 to = p.parent.InverseTransformVector(way.normalized * all.size.magnitude * 0.28f);
            float a = i * 0.1f, b = (parts.Count - 1 - i) * 0.1f;
            Move(off, path, Vector3.zero, to, a, a + 0.5f); Move(on, path, to, Vector3.zero, b, b + 0.35f);
            if (Spinners.Any(s => p.name.StartsWith(s)))
            {
                // Turn around the axis the part is roundest about: the two sides that are most alike.
                Vector3 s = p.GetComponent<MeshFilter>().sharedMesh.bounds.size; float x = Mathf.Abs(s.y - s.z), y = Mathf.Abs(s.x - s.z), z = Mathf.Abs(s.x - s.y);
                string axis = x <= y && x <= z ? "x" : y <= z ? "y" : "z";
                spin.SetCurve(path, typeof(Transform), "localEulerAngles." + axis, AnimationCurve.Linear(0, 0, 1, 360));
                foreach (string other in new[] { "x", "y", "z" }) if (other != axis) spin.SetCurve(path, typeof(Transform), "localEulerAngles." + other, AnimationCurve.Constant(0, 1, 0));
            }
        }
        var loop = AnimationUtility.GetAnimationClipSettings(spin); loop.loopTime = true; AnimationUtility.SetAnimationClipSettings(spin, loop);
        foreach (var c in new[] { off, on, spin }) AssetDatabase.CreateAsset(c, $"{folder}/{c.name}.anim");

        // Two layers, so parts can spin while they come off. Turn on the "Apart" switch to take it apart.
        var ctrl = AnimatorController.CreateAnimatorControllerAtPath($"{folder}/{name}.controller"); ctrl.AddParameter("Apart", AnimatorControllerParameterType.Bool);
        var sm = ctrl.layers[0].stateMachine; var idle = sm.AddState("Together"); var sOff = sm.AddState("Parts_Off"); var sOn = sm.AddState("Parts_On"); sOff.motion = off; sOn.motion = on; sm.defaultState = idle;
        Link(idle, sOff, true); Link(sOff, sOn, false); Link(sOn, sOff, true);
        ctrl.AddLayer("Spin"); var layers = ctrl.layers; layers[1].defaultWeight = 1; ctrl.layers = layers; ctrl.layers[1].stateMachine.AddState("Spin").motion = spin;
        holder.AddComponent<Animator>().runtimeAnimatorController = ctrl;

        string prefab = $"{folder}/{name}.prefab"; PrefabUtility.SaveAsPrefabAsset(holder, prefab); Object.DestroyImmediate(holder); AssetDatabase.SaveAssets();
        Debug.Log($"Set up {name}: {mats.Count} materials, {parts.Count} parts that come off, 3 clips."); return prefab;
    }
    private static void Link(AnimatorState from, AnimatorState to, bool apart)
    {
        var t = from.AddTransition(to); t.hasExitTime = false; t.duration = 0.05f; t.AddCondition(apart ? AnimatorConditionMode.If : AnimatorConditionMode.IfNot, 0, "Apart");
    }
    private static void Move(AnimationClip clip, string path, Vector3 from, Vector3 to, float start, float end)
    {
        for (int i = 0; i < 3; i++) clip.SetCurve(path, typeof(Transform), "localPosition." + "xyz"[i], new AnimationCurve(new Keyframe(0, from[i]), new Keyframe(start, from[i], 0, 0), new Keyframe(end, to[i], 0, 0)));
    }
    private static Bounds Bounds(GameObject g)
    {
        var r = g.GetComponentsInChildren<Renderer>(); var b = r[0].bounds; foreach (var x in r) b.Encapsulate(x.bounds); return b;
    }
}
