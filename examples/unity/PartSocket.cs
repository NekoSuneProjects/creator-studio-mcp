using UdonSharp;
using UnityEngine;
using VRC.SDK3.Components;
using VRC.SDKBase;

/// <summary>A place where a loose part clips on. Put it on the Socket object. The part needs PartPickup, VRC Pickup, VRC Object Sync,
/// a Rigidbody and a collider. Only "is it on?" is synced here. Object Sync moves the part while it is off.</summary>
[UdonBehaviourSyncMode(BehaviourSyncMode.Manual)]
public class PartSocket : UdonSharpBehaviour
{
    public PartPickup part;
    [Tooltip("How close it must be to clip on, in metres")] public float range = 0.2f;
    public AudioSource click;

    [UdonSynced] private bool _on = true;
    private bool _shown = true;
    private Transform _part;

    private void Start() { _part = part.transform; }

    public void TakeOff() { Set(false); }
    public void TryPutOn() { if (Vector3.Distance(_part.position, transform.position) <= range) Set(true); }

    private void Set(bool on)
    {
        if (_on == on) return;
        Networking.SetOwner(Networking.LocalPlayer, gameObject);
        _on = on; RequestSerialization(); Show();
    }
    public override void OnDeserialization() { Show(); }
    private void Show()
    {
        if (_shown == _on) return;
        _shown = _on;
        if (_on && Utilities.IsValid(click)) click.Play();
    }
    // Runs after players and synced objects have moved, so the part never lags behind the gun.
    public override void PostLateUpdate() { if (_on) _part.SetPositionAndRotation(transform.position, transform.rotation); }
}
