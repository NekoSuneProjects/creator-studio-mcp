using System.Collections.Generic;
using System.IO;
using System.Linq;
using UnityEditor;
using UnityEditor.SceneManagement;
using UnityEngine;
using UnityEngine.Rendering;

/// <summary>Tools > Creator Studio > Start a world. It makes a new scene with simple shapes to learn from: a room, a stage, lights, a spawn and a mirror.
/// It looks at what is installed first and only uses that. Needs ProjectScan.cs next to it. Swap the simple shapes for things you make yourself.</summary>
public static class WorldBuilder
{
    private const string Sdk = "Packages/com.vrchat.worlds/Samples/UdonExampleScene/Prefabs/", Music = "Packages/com.llealloo.audiolink/Runtime/AudioLink.prefab";

    [MenuItem("Tools/Creator Studio/Start a world")]
    private static void Run()
    {
        if (!EditorSceneManager.SaveCurrentModifiedScenesIfUserWantsTo()) return;
        EditorUtility.DisplayDialog("Start a world", Build("Assets", 16f, 6f, new Color(0.8f, 0.15f, 1f)), "OK");
    }

    /// <summary>Makes and saves the scene. Gives back a short report.</summary>
    public static string Build(string folder, float size, float height, Color glow)
    {
        var have = ProjectScan.Find().Select(f => f.name).ToList(); var report = new List<string>();
        var scene = EditorSceneManager.NewScene(NewSceneSetup.EmptyScene, NewSceneMode.Single);
        string path = AssetDatabase.GenerateUniqueAssetPath(folder + "/Starter_World.unity"), mats = path.Replace(".unity", "_Materials");
        AssetDatabase.CreateFolder(folder, Path.GetFileName(mats));
        bool audioLink = have.Contains("AudioLink");
        Material dark = Mat(mats, "Dark", new Color(0.09f, 0.09f, 0.11f), Color.black, false), neon = Mat(mats, "Neon", Color.black, glow * 2f, audioLink), bars = MusicMat(mats, neon);

        var room = new GameObject("Room").transform; float half = size / 2f;
        Box(room, "Floor", new Vector3(0, -0.1f, 0), new Vector3(size, 0.2f, size), dark);
        Box(room, "Ceiling", new Vector3(0, height + 0.1f, 0), new Vector3(size, 0.2f, size), dark);
        for (int i = 0; i < 4; i++)
        {
            Quaternion turn = Quaternion.Euler(0, i * 90f, 0);
            Box(room, "Wall", turn * new Vector3(0, height / 2f, half + 0.1f), new Vector3(size + 0.4f, height, 0.2f), dark, turn);
            Box(room, "Neon line", turn * new Vector3(0, 0.15f, half - 0.03f), new Vector3(size, 0.06f, 0.04f), neon, turn, false);
            Box(room, "Neon corner", turn * new Vector3(half - 0.05f, height / 2f, half - 0.05f), new Vector3(0.08f, height, 0.08f), neon, turn, false);
        }

        // The stage is 0.6 m high, with steps you can walk up.
        var stage = new GameObject("Stage").transform; float front = half - 4f;
        Box(stage, "Stage floor", new Vector3(0, 0.3f, half - 2f), new Vector3(size * 0.6f, 0.6f, 4f), dark);
        Box(stage, "Stage edge", new Vector3(0, 0.56f, front - 0.02f), new Vector3(size * 0.6f, 0.05f, 0.04f), neon, null, false);
        for (int i = 0; i < 2; i++) Box(stage, "Step", new Vector3(0, 0.1f + i * 0.1f, front - 0.6f + i * 0.4f), new Vector3(2f, 0.2f + i * 0.2f, 0.4f), dark);
// A flat picture, not a box, so the bars stand the right way up.
        var wall = GameObject.CreatePrimitive(PrimitiveType.Quad).transform; wall.name = "Music wall"; wall.SetParent(stage); Object.DestroyImmediate(wall.GetComponent<Collider>());
        wall.position = new Vector3(0, (height + 0.6f) / 2f, half - 0.04f); wall.localScale = new Vector3(size * 0.95f, height - 0.8f, 1f); wall.GetComponent<Renderer>().sharedMaterial = bars;
        Box(stage, "Screen", new Vector3(0, height * 0.55f, half - 0.2f), new Vector3(size * 0.4f, size * 0.225f, 0.1f), dark, null, false);

        var lights = new GameObject("Lights").transform;
        for (int i = -1; i <= 1; i += 2)
        {
            var l = new GameObject("Light").AddComponent<Light>(); l.transform.SetParent(lights); l.transform.position = new Vector3(i * size * 0.25f, height - 0.6f, 0);
            l.type = LightType.Point; l.range = size; l.intensity = 1.1f; l.color = Color.Lerp(Color.white, glow, 0.35f); l.lightmapBakeType = LightmapBakeType.Baked; l.shadows = LightShadows.Soft;
        }
        RenderSettings.ambientMode = AmbientMode.Flat; RenderSettings.ambientLight = new Color(0.12f, 0.11f, 0.15f);

        if (have.Contains("VRChat SDK player"))
        {
            GameObject world = Add(Sdk + "VRCWorld.prefab", new Vector3(0, 0.05f, -half + 2f));
            if (world) { SetFloat(world, "RespawnHeightY", -10f); report.Add("Spawn: ready, facing the stage. People who fall come back at -10 m."); }
            GameObject screen = GameObject.Find("Screen"); Vector3 spot = screen.transform.position + Vector3.back * 0.1f;
            report.Add("Video: " + ProjectScan.AddSimplePlayer(spot));
            GameObject player = scene.GetRootGameObjects().FirstOrDefault(g => g.name.StartsWith("UdonSyncPlayer")); var pictures = player ? player.GetComponentsInChildren<MeshRenderer>() : null;
            if (pictures != null && pictures.Length > 0)
            {
                // This player has its own screen, so put that one in the middle and take the empty one away.
                Renderer big = pictures.OrderByDescending(r => r.bounds.size.x * r.bounds.size.y).First();
                player.transform.position += spot - big.bounds.center; Object.DestroyImmediate(screen);
                // The box for links goes in front of the stage, small and at hand height.
                var box = player.GetComponentInChildren<Canvas>();
                if (box) { box.transform.localScale *= 0.3f; box.transform.position = new Vector3(size * 0.22f, 1.3f, front - 0.3f); }
            }
            GameObject mirror = Add(Sdk + "VRCMirror.prefab", new Vector3(-half + 0.1f, 1.6f, -1f));
            if (mirror) { mirror.transform.rotation = Quaternion.Euler(0, -90f, 0); mirror.SetActive(false); report.Add("Mirror: added and off, because mirrors are slow. Give it a button."); }
        }
        else report.Add("VRChat Worlds SDK is not installed, so there is no spawn yet. Add it in the VRChat Creator Companion.");

        if (audioLink && Add(Music, Vector3.zero)) report.Add("AudioLink: added. The neon follows the music when you link your music or video player to it.");
        else report.Add("AudioLink is not installed. The neon glows by itself. Add AudioLink in the Creator Companion if you want it to follow music.");

        EditorSceneManager.SaveScene(scene, path);
        report.Insert(0, "Made " + path); report.Add("Next: bake the lights, then swap the simple shapes for your own work.");
        return string.Join("\n", report);
    }

    private static Material Mat(string folder, string name, Color colour, Color glow, bool music)
    {
        Shader own = Shader.Find("Creator Studio/Neon Metal"); bool lit = glow.maxColorComponent > 0;
        var m = new Material(lit && own ? own : Shader.Find("Standard")) { name = name, color = colour, enableInstancing = true };
        if (lit) { m.EnableKeyword("_EMISSION"); m.SetColor("_EmissionColor", glow); m.globalIlluminationFlags = MaterialGlobalIlluminationFlags.BakedEmissive; if (own && music) m.SetFloat("_UseAudio", 1); }
        else m.SetFloat("_Glossiness", 0.55f);
        AssetDatabase.CreateAsset(m, $"{folder}/{name}.mat"); return m;
    }

    private static Material MusicMat(string folder, Material other)
    {
        Shader s = Shader.Find("Creator Studio/Music Lights"); if (!s) return other;
        var m = new Material(s) { name = "Music bars", enableInstancing = true }; AssetDatabase.CreateAsset(m, folder + "/Music bars.mat"); return m;
    }

    private static void Box(Transform parent, string name, Vector3 at, Vector3 size, Material m, Quaternion? turn = null, bool solid = true)
    {
        var g = GameObject.CreatePrimitive(PrimitiveType.Cube); g.name = name; g.transform.SetParent(parent); g.transform.SetPositionAndRotation(at, turn ?? Quaternion.identity); g.transform.localScale = size;
        g.GetComponent<Renderer>().sharedMaterial = m; if (!solid) Object.DestroyImmediate(g.GetComponent<Collider>());
        GameObjectUtility.SetStaticEditorFlags(g, StaticEditorFlags.ContributeGI | StaticEditorFlags.BatchingStatic | StaticEditorFlags.OccludeeStatic | StaticEditorFlags.OccluderStatic | StaticEditorFlags.ReflectionProbeStatic);
    }

    private static GameObject Add(string prefab, Vector3 at)
    {
        var asset = AssetDatabase.LoadAssetAtPath<GameObject>(prefab); if (!asset) return null;
        var g = (GameObject)PrefabUtility.InstantiatePrefab(asset); g.transform.position = at; return g;
    }

    private static void SetFloat(GameObject g, string field, float value)
    {
        foreach (var c in g.GetComponents<MonoBehaviour>().Where(x => x)) { var s = new SerializedObject(c); var p = s.FindProperty(field); if (p != null) { p.floatValue = value; s.ApplyModifiedPropertiesWithoutUndo(); } }
    }
}
