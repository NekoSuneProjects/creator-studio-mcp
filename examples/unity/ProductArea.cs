using UdonSharp;
using UnityEngine;
using VRC.Economy;
using VRC.SDKBase;

/// <summary>Shows things only to people who own an Udon product, and a buy button to everyone else.
/// Leave this object on: scripts on objects that are off miss most store events.</summary>
[UdonBehaviourSyncMode(BehaviourSyncMode.None)]
public class ProductArea : UdonSharpBehaviour
{
    [Tooltip("Make it with VRChat SDK > UdonProducts Manager")] public UdonProduct product;
    [Tooltip("Listing ID from My Listings, starts with prod_")] public string listing;
    [Header("Only for owners")] public GameObject[] forOwners;
    [Header("For everyone else, with the buy button")] public GameObject[] forOthers;

    private void Start() { Show(false); }
    // Purchases are not there yet in Start, so wait for these events.
    public override void OnPurchasesLoaded(IProduct[] products, VRCPlayerApi player) { if (player.isLocal) Check(); }
    public override void OnPurchaseConfirmedMultiple(IProduct bought, VRCPlayerApi player, bool isNew, int quantity) { if (player.isLocal && bought.Equals(product)) Show(true); }
    public override void OnPurchaseExpired(IProduct old, VRCPlayerApi player) { if (player.isLocal && old.Equals(product)) Show(false); }

    /// <summary>The buy button calls this.</summary>
    public void Buy() { Store.OpenListing(listing); }

    private void Check() { Show(Store.DoesPlayerOwnProduct(Networking.LocalPlayer, product)); }
    private void Show(bool owner)
    {
        foreach (GameObject g in forOwners) g.SetActive(owner);
        foreach (GameObject g in forOthers) g.SetActive(!owner);
    }
}
