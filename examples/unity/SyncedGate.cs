using UdonSharp;
using UnityEngine;
using VRC.SDKBase;

/// <summary>A gate, door or bridge that opens for everyone. Put it on the button, and drag in the moving part.
/// The state is a synced value, so people who join late see it right.</summary>
[UdonBehaviourSyncMode(BehaviourSyncMode.Manual)]
public class SyncedGate : UdonSharpBehaviour
{
    [Tooltip("The part that moves")] public Transform gate;
    [Tooltip("How far it slides, in metres")] public Vector3 openMove = new Vector3(0, 3, 0);
    [Tooltip("How far it turns, in degrees")] public Vector3 openTurn;
    [Tooltip("Seconds to open")] public float seconds = 1.5f;
    public AudioSource sound;

    [UdonSynced] private bool _open;
    private Vector3 _startPos; private Quaternion _startTurn; private float _now; private bool _shown;

    private void Start() { _startPos = gate.localPosition; _startTurn = gate.localRotation; _now = _open ? 1 : 0; _shown = _open; Place(); enabled = false; }

    public override void Interact()
    {
        Networking.SetOwner(Networking.LocalPlayer, gameObject); // 1. own it
        _open = !_open;                                         // 2. change it
        RequestSerialization();                                 // 3. send it
        Show();                                                 // 4. show it for yourself
    }
    public override void OnDeserialization() { Show(); }        // everyone else, and people who join late

    private void Show()
    {
        if (_shown == _open) return;
        _shown = _open; enabled = true; // Update runs only while it moves
        if (Utilities.IsValid(sound)) sound.Play();
    }
    private void Update()
    {
        _now = Mathf.MoveTowards(_now, _open ? 1 : 0, Time.deltaTime / Mathf.Max(0.01f, seconds)); Place();
        if (_now == (_open ? 1 : 0)) enabled = false;
    }
    private void Place()
    {
        float t = Mathf.SmoothStep(0, 1, _now);
        gate.localPosition = _startPos + openMove * t; gate.localRotation = _startTurn * Quaternion.Euler(openTurn * t);
    }
}
