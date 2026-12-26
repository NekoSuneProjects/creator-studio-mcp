using UdonSharp;
using UnityEngine;
using UnityEngine.UI;
using VRC.SDK3.Persistence;
using VRC.SDKBase;

/// <summary>A settings menu that is only for the person using it: pages, mirrors, props and volume. It remembers the volume for next time.
/// UI buttons call these methods with "UdonBehaviour.SendCustomEvent".</summary>
[UdonBehaviourSyncMode(BehaviourSyncMode.None)]
public class WorldMenu : UdonSharpBehaviour
{
    private const string VolumeKey = "menu_volume";
    [Header("Pages, one object each")] public GameObject[] pages;
    [Header("Things to turn on and off")] public GameObject mirror; public GameObject props;
    [Header("Volume")] public Slider volume; public AudioSource[] music;
    private bool _ready, _saving;

    private void Start() { Open(0); Volume(); }
    public void Page0() { Open(0); }
    public void Page1() { Open(1); }
    public void Page2() { Open(2); }
    public void ToggleMirror() { mirror.SetActive(!mirror.activeSelf); }
    public void ToggleProps() { props.SetActive(!props.activeSelf); }

    private void Open(int page) { for (int i = 0; i < pages.Length; i++) pages[i].SetActive(i == page); }

    /// <summary>The slider calls this in "On Value Changed".</summary>
    public void Volume()
    {
        foreach (AudioSource a in music) if (Utilities.IsValid(a)) a.volume = volume.value * volume.value;
        // Every save sends all of the player's data, so save once, 2 seconds after the slider starts to move.
        if (_ready && !_saving) { _saving = true; SendCustomEventDelayedSeconds(nameof(SaveVolume), 2); }
    }
    public void SaveVolume() { _saving = false; PlayerData.SetFloat(VolumeKey, volume.value); }
    // Saved data is only there after this event. Saving before it would wipe the old value.
    public override void OnPlayerRestored(VRCPlayerApi player)
    {
        if (!player.isLocal) return;
        if (PlayerData.HasKey(player, VolumeKey)) volume.SetValueWithoutNotify(PlayerData.GetFloat(player, VolumeKey));
        _ready = true; Volume();
    }
}
