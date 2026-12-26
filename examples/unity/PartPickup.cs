using UdonSharp;
using UnityEngine;

/// <summary>Put it on a loose part. It tells the socket when somebody grabs or drops the part.</summary>
[UdonBehaviourSyncMode(BehaviourSyncMode.None)]
public class PartPickup : UdonSharpBehaviour
{
    public PartSocket socket;
    public override void OnPickup() { socket.TakeOff(); }
    public override void OnDrop() { socket.TryPutOn(); }
}
