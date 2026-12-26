using System.Collections.Generic;
using System.IO;
using System.Linq;
using UnityEditor;
using UnityEngine;

/// <summary>Tools > Creator Studio > Scan my project. It lists the video players, music lights, games and world tools this project has.
/// It only reads. It never downloads or changes anything.</summary>
public static class ProjectScan
{
    public class Found { public string kind, name, where; }

    // kind | name | how to spot it: a package id, folder:Name, or file:Name.cs
    private static readonly string[] Known =
    {
        "Video player|VRChat SDK player|com.vrchat.worlds",
        "Video player|ProTV|dev.architech.protv",
        "Video player|VizVid|idv.jlchntoz.vvmw",
        "Video player|VideoTXL|com.texelsaur.video",
        "Video player|YamaPlayer|net.kwxxw.yama-stream",
        "Video player|KineLVideoPlayer|la.niri.videoplayer",
        "Video player|iwaSync3|folder:iwaSync3",
        "Video player|USharpVideo|folder:USharpVideo",
        "Video player|SynMediaPlayer|folder:SynMediaPlayer",
        "Video player|RiskiPlayer|file:RiskiPlayer.cs",
        "Video player|Asoyon|io.github.y0f.asoyon",
        "Video add-on|USharpVideo Subtitles|folder:USharpVideoSubtitles",
        "Music lights|AudioLink|com.llealloo.audiolink",
        "Music lights|VR Stage Lighting|com.acchosen.vr-stage-lighting",
        "Music lights|MIDIDMX|com.micksam7.mididmx",
        "Music lights|AutoLink|com.lackofbindings.autolink",
        "Music lights|ALMultiVis|file:ALMultiVisEnum.cs",
        "Music lights|AudioLink adapter for USharpVideo|file:Audiolink_USVideo_Adapter.cs",
        "Music lights|UDJ-1000|folder:UDJ-1000",
        "Music lights|3DJ|com.happyrobot33.3dj",
        "World light|LTCGI|at.pimaker.ltcgi",
        "World light|VRC Light Volumes|red.sim.lightvolumes",
        "Game|VRCBilliards CE|com.vrcbilliards.vrcbce",
        "Game|MS-VRCSA Billiards, Cheese version|folder:BilliardsModule",
        "Game|EmyChess|com.emymin.emychess",
        "Game|Udon Combat System|com.toly65.udon-combat-system",
        "Game|SaccFlight and Vehicles|io.github.sacchan-vrc.sacc-flight-and-vehicles",
        "World tool|VRWorld Toolkit|dev.onevr.vrworldtoolkit",
        "World tool|UdonVoiceUtils|tlp.udonvoiceutils",
        "World tool|UdonPortals|aurycat.udonportals",
        "World tool|NUMovement|com.nessie.udon.movement",
        "World tool|Udon Player Platform Hook|file:UdonPlatformHook.cs",
        "World tool|Portable World Menu|chirp.reava.portableworldmenu",
        "World tool|UwUtils|chirp.reava.uwutils",
        "World tool|UdonNotifier|folder:UdonNotifier",
        "World tool|Udon Radio Communications|com.nekometer.esnya.udon-radio-communications",
        "World tool|DistanceCullingMirrors|file:SetMirrorCullDistances.cs",
        "World prop|QvPen|net.ureishi.qvpen",
        "World prop|VRCMarker|com.z3y.vrcmarker",
        "World prop|UdonKeypad|file:KeypadButton.cs",
        "World prop|Inventory System|file:SetupInventory.cs",
        "World prop|Immersive Interactions|com.janooba.immersive-interactions",
        "World prop|VRCTZ Hologram|idv.jlchntoz.vrctzhologram",
    };
    private const string SdkPlayers = "Packages/com.vrchat.worlds/Samples/UdonExampleScene/Prefabs/VideoPlayers/";

    public static List<Found> Find()
    {
        var found = new List<Found>();
        string[] folders = Directory.GetDirectories("Assets", "*", SearchOption.AllDirectories), scripts = Directory.GetFiles("Assets", "*.cs", SearchOption.AllDirectories);
        foreach (string row in Known)
        {
            string[] p = row.Split('|'); string mark = p[2], where = null;
            if (mark.StartsWith("folder:")) where = folders.FirstOrDefault(f => Path.GetFileName(f) == mark.Substring(7));
            else if (mark.StartsWith("file:")) where = scripts.FirstOrDefault(f => Path.GetFileName(f) == mark.Substring(5));
            else if (AssetDatabase.IsValidFolder("Packages/" + mark)) where = "Packages/" + mark;
            if (where != null) found.Add(new Found { kind = p[0], name = p[1], where = where.Replace('\\', '/') });
        }
        // Players that are not on the list: any other script that drives a VRChat video player.
        var places = Directory.GetDirectories("Packages").Where(d => !Path.GetFileName(d).StartsWith("com.vrchat.")).SelectMany(d => Directory.GetFiles(d, "*.cs", SearchOption.AllDirectories)).Concat(scripts);
        foreach (string file in places)
        {
            string path = file.Replace('\\', '/');
            if (path.Contains("/Editor/") || found.Any(f => path.StartsWith(f.where + "/") || path == f.where)) continue;
            if (File.ReadAllText(file).Contains("BaseVRCVideoPlayer")) found.Add(new Found { kind = "Other video script", name = Path.GetFileNameWithoutExtension(path), where = path });
        }
        return found;
    }

    /// <summary>Installed video players, without the simple one that comes with VRChat.</summary>
    public static List<Found> Players() => Find().Where(f => f.kind == "Video player" && f.name != "VRChat SDK player").ToList();

    /// <summary>Video players in the scene that is open now.</summary>
    public static int PlayersInScene() => Object.FindObjectsOfType<MonoBehaviour>(true).Count(m => { for (var t = m.GetType(); t != null; t = t.BaseType) if (t.Name == "BaseVRCVideoPlayer") return true; return false; });

    public static string Report()
    {
        var found = Find(); var lines = new List<string>();
        foreach (var group in found.GroupBy(f => f.kind)) lines.Add(group.Key + ": " + string.Join(", ", group.Select(f => f.name).Distinct().Take(12)));
        lines.Add("Video players in this scene: " + PlayersInScene());
        if (Players().Count > 1) lines.Add("You have more than one video player. Use one of them for each screen, or they can block each other's links.");
        if (!found.Any(f => f.name == "AudioLink")) lines.Add("AudioLink is not installed, so lights can't follow the music yet.");
        var other = UnityEditor.PackageManager.PackageInfo.GetAllRegisteredPackages().Where(p => !p.name.StartsWith("com.unity.") && !found.Any(f => f.where == "Packages/" + p.name)).Select(p => p.displayName).ToList();
        if (other.Count > 0) lines.Add("Other packages: " + string.Join(", ", other));
        return string.Join("\n", lines);
    }

    [MenuItem("Tools/Creator Studio/Scan my project")]
    private static void Run() { string text = Report(); Debug.Log(text); EditorUtility.DisplayDialog("Scan my project", text, "OK"); }

    [MenuItem("Tools/Creator Studio/Add a simple video player")]
    private static void AddRun() { EditorUtility.DisplayDialog("Add a simple video player", AddSimplePlayer(new Vector3(0, 2, 5)), "OK"); }

    /// <summary>Adds VRChat's own player, but only if nothing better is installed and the scene has none.</summary>
    public static string AddSimplePlayer(Vector3 at)
    {
        var have = Players();
        if (PlayersInScene() > 0) return "This scene already has a video player. Nothing was added.";
        if (have.Count > 0) return "You already have " + string.Join(" and ", have.Select(f => f.name)) + " installed. Drag its prefab in from " + have[0].where + ". Nothing was added.";
        var asset = AssetDatabase.LoadAssetAtPath<GameObject>(SdkPlayers + "UdonSyncPlayer (AVPro).prefab");
        if (!asset) return "The VRChat Worlds SDK is not installed. Add it in the VRChat Creator Companion.";
        var g = (GameObject)PrefabUtility.InstantiatePrefab(asset); g.transform.position = at; Undo.RegisterCreatedObjectUndo(g, "Add video player");
        return "Added VRChat's own player. It plays videos and live streams. Use Build & Test to see it, because it does not play inside Unity.";
    }
}
