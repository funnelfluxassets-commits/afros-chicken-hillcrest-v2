import React from 'react';
import { useCart } from '../context/CartContext';
import { isItemOutOfStock } from '../services/stockService';
import { useAfrosOperatingHours } from '../services/storeHours';
import { X, Trash2, Plus, Minus, ShoppingBag, ArrowRight, Check, AlertCircle, Clock } from 'lucide-react';
import { ChickenWingIcon } from './icons/ChickenWingIcon';
import { DeliveryMotorbikeIcon } from './icons/DeliveryMotorbikeIcon';
import { getCdnThumbnailUrl } from '../utils/cdn';

interface CartDrawerProps {
  onOpenCheckout: () => void;
}

export const CartDrawer: React.FC<CartDrawerProps> = ({ onOpenCheckout }) => {
  const {
    items,
    isCartOpen,
    setIsCartOpen,
    removeItem,
    updateQuantity,
    subtotal,
    deliveryFee,
    tip,
    setTip,
    grandTotal,
    orderMode,
    setOrderMode,
    selectedStore,
    clearCart,
  } = useCart();

  const operatingHours = useAfrosOperatingHours();

  if (!isCartOpen) return null;

  const isSelectedModeOpen =
    orderMode === 'delivery' ? operatingHours.delivery.isOpen : operatingHours.collection.isOpen;

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-black/70 backdrop-blur-sm animate-fadeIn">
      <div
        className="relative w-full max-w-md h-full bg-white border-l border-zinc-200 shadow-2xl flex flex-col text-zinc-900"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Drawer Header */}
        <div className="p-4 sm:p-5 border-b border-zinc-200 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-[#FFD100]/15 text-[#FFD100]">
              <ShoppingBag className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base sm:text-lg font-black tracking-tight">Your Order</h2>
              <p className="text-[11px] text-zinc-600 font-medium">
                Afro’s Chicken (Hillcrest)
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setIsCartOpen(false)}
            className="py-1.5 px-3 rounded-xl bg-[#FFD100] hover:bg-[#e6bd00] border-2 border-black text-black transition-all text-xs font-black flex items-center gap-1.5 cursor-pointer shadow-xs"
            aria-label="Add More Items"
            title="Return to menu to add more items"
          >
            <Plus className="w-3.5 h-3.5 text-black stroke-[3]" />
            <span>ADD ITEMS</span>
          </button>
        </div>

        {/* Order Mode Toggle (Collection vs Delivery) */}
        <div className="p-3 bg-zinc-50 border-b border-zinc-200 space-y-2">
          <div className="grid grid-cols-2 gap-1.5 p-1 bg-zinc-100 rounded-xl border border-zinc-300 text-xs font-bold">
            <button
              type="button"
              disabled={!operatingHours.collection.isOpen}
              onClick={() => operatingHours.collection.isOpen && setOrderMode('collection')}
              className={`py-2 px-2 rounded-lg flex flex-col items-center justify-center gap-0.5 transition-all ${
                !operatingHours.collection.isOpen
                  ? 'bg-zinc-200/70 text-zinc-400 cursor-not-allowed'
                  : orderMode === 'collection'
                  ? 'bg-[#FFD100] text-black font-black border-2 border-black shadow-xs cursor-pointer'
                  : 'text-zinc-600 hover:text-black font-bold cursor-pointer'
              }`}
            >
              <span className="flex items-center gap-1.5">
                <ShoppingBag className="w-3.5 h-3.5 shrink-0" />
                <span>Collection</span>
                {operatingHours.collection.isOpen && orderMode === 'collection' && (
                  <Check className="w-3.5 h-3.5 stroke-[3]" />
                )}
              </span>
              <span className="text-[10px] font-bold opacity-80">
                {operatingHours.collection.isOpen ? '09:00 – 19:45' : operatingHours.collection.shortLabel}
              </span>
            </button>
            <button
              type="button"
              disabled={!operatingHours.delivery.isOpen}
              onClick={() => operatingHours.delivery.isOpen && setOrderMode('delivery')}
              className={`py-2 px-2 rounded-lg flex flex-col items-center justify-center gap-0.5 transition-all ${
                !operatingHours.delivery.isOpen
                  ? 'bg-zinc-200/70 text-zinc-400 cursor-not-allowed'
                  : orderMode === 'delivery'
                  ? 'bg-[#FFD100] text-black font-black border-2 border-black shadow-xs cursor-pointer'
                  : 'text-zinc-600 hover:text-black font-bold cursor-pointer'
              }`}
            >
              <span className="flex items-center gap-1.5">
                <DeliveryMotorbikeIcon className="w-3.5 h-3.5 shrink-0" />
                <span>Delivery</span>
                {operatingHours.delivery.isOpen && orderMode === 'delivery' && (
                  <Check className="w-3.5 h-3.5 stroke-[3]" />
                )}
              </span>
              <span className="text-[10px] font-bold opacity-80">
                {operatingHours.delivery.isOpen ? '09:00 – 19:15' : operatingHours.delivery.shortLabel}
              </span>
            </button>
          </div>

          {(!operatingHours.delivery.isOpen || !operatingHours.collection.isOpen) && (
            <div
              className={`px-3 py-2 rounded-xl border text-[11px] font-bold flex items-start gap-2 ${
                operatingHours.collection.isOpen
                  ? 'bg-amber-50 border-amber-300 text-amber-900'
                  : 'bg-red-50 border-red-200 text-red-800'
              }`}
            >
              <Clock className="w-3.5 h-3.5 shrink-0 mt-0.5" />
              <span>
                {operatingHours.collection.isOpen
                  ? operatingHours.delivery.message
                  : operatingHours.collection.message}
              </span>
            </div>
          )}
        </div>

        {/* Items List */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-3.5 bg-white">
          {items.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-center p-6 text-zinc-500">
              <div className="w-16 h-16 rounded-full bg-[#FFD100] border-2 border-black flex items-center justify-center mb-3 shadow-md">
                <span className="text-2xl">🔥</span>
              </div>
              <h3 className="text-base font-black text-black">Your basket is empty</h3>
              <p className="text-xs text-zinc-600 mt-1 max-w-xs font-medium">
                Explore our flame-grilled chicken, burgers, strips, and hand-cut tjips to build your feast.
              </p>
            </div>
          ) : (
            items.map((item) => {
              const isOut = isItemOutOfStock(item.menuItem.id);

              return (
                <div
                  key={item.id}
                  className={`p-3.5 rounded-2xl border flex items-start gap-3 relative group shadow-xs ${
                    isOut ? 'bg-amber-50/60 border-amber-300' : 'bg-zinc-100 border-zinc-300'
                  }`}
                >
                {/* Item Thumbnail */}
                <div className="w-14 h-14 rounded-xl overflow-hidden bg-white shrink-0 border border-zinc-300">
                  {item.menuItem.image ? (
                    <img
                      src={getCdnThumbnailUrl(item.menuItem.image)}
                      alt={item.menuItem.name}
                      width="56"
                      height="56"
                      loading="lazy"
                      decoding="async"
                      className="w-full h-full object-cover"
                      onError={(e) => {
                        const target = e.target as HTMLImageElement;
                        if (item.menuItem.image && target.src !== item.menuItem.image) {
                          target.src = item.menuItem.image;
                        } else {
                          target.src = '/assets/afros/images/afros-burger.jpg';
                        }
                      }}
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center text-xl">🔥</div>
                  )}
                </div>

                {/* Details */}
                <div className="flex-1 min-w-0 pr-1">
                  <div className="flex items-start justify-between gap-1">
                    <h4 className="text-xs sm:text-sm font-black text-black truncate">
                      {item.menuItem.name}
                    </h4>
                    <span className="text-xs sm:text-sm font-black text-black shrink-0">
                      R{item.itemTotal.toFixed(2)}
                    </span>
                  </div>

                  {/* Customizations */}
                  <div className="text-[11px] text-zinc-700 mt-1 space-y-0.5">
                    {item.customization?.preparationStyle && (
                      <div className="uppercase text-black font-black bg-zinc-200 px-1.5 py-0.5 rounded inline-block text-[10px] mr-1 border border-zinc-300">
                        {item.customization.preparationStyle}
                      </div>
                    )}
                    {item.customization?.flavour && (
                      <div className="capitalize text-black font-black bg-[#FFD100]/40 px-1.5 py-0.5 rounded inline-block text-[10px] mr-1">
                        Flavour: {item.customization.flavour}
                      </div>
                    )}
                    {item.customization?.side && (
                      <div className="font-semibold text-zinc-700">Side: {item.customization.side}</div>
                    )}
                    {item.customization?.extras?.map((e) => (
                      <div key={e.name} className="text-zinc-600 font-medium">
                        + {e.name}
                      </div>
                    ))}
                    {item.customization?.notes && (
                      <div className="italic text-zinc-500">"{item.customization.notes}"</div>
                    )}
                    {isOut && (
                      <div className="mt-2 flex items-center gap-1.5 text-[11px] font-bold text-amber-800 bg-amber-100/90 px-2.5 py-1 rounded-lg">
                        <AlertCircle className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                        <span>Item is sold out today. Please remove to continue.</span>
                      </div>
                    )}
                  </div>

                  {/* Quantity & Remove controls */}
                  <div className="flex items-center justify-between mt-2.5 pt-2 border-t border-zinc-200">
                    <div className="flex items-center bg-white border border-zinc-300 rounded-lg p-0.5 shadow-2xs">
                      <button
                        type="button"
                        onClick={() => updateQuantity(item.id, -1)}
                        className="w-6 h-6 rounded flex items-center justify-center text-zinc-700 hover:text-black hover:bg-zinc-100 cursor-pointer"
                      >
                        <Minus className="w-3 h-3" />
                      </button>
                      <span className="w-6 text-center text-xs font-black text-black">{item.quantity}</span>
                      <button
                        type="button"
                        onClick={() => updateQuantity(item.id, 1)}
                        className="w-6 h-6 rounded flex items-center justify-center text-zinc-700 hover:text-black hover:bg-zinc-100 cursor-pointer"
                      >
                        <Plus className="w-3 h-3" />
                      </button>
                    </div>

                    <button
                      type="button"
                      onClick={() => removeItem(item.id)}
                      className="p-1.5 rounded-lg text-zinc-400 hover:text-red-600 hover:bg-red-50 transition-colors cursor-pointer"
                      title="Remove item"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            );
          })
          )}
        </div>

        {/* Drawer Footer / Summary & Checkout */}
        {items.length > 0 && (
          <div className="p-4 sm:p-5 bg-zinc-50 border-t border-zinc-200 space-y-3">
            <div className="space-y-1.5 text-xs text-zinc-700">
              <div className="flex justify-between">
                <span className="font-semibold text-zinc-600">Subtotal</span>
                <span className="text-black font-black text-sm">R{subtotal.toFixed(2)}</span>
              </div>
              {orderMode === 'delivery' && (
                <>
                  <div className="flex justify-between">
                    <span className="font-semibold text-zinc-600">Delivery Fee</span>
                    <span className="text-black font-black text-sm">R{deliveryFee.toFixed(2)}</span>
                  </div>
                  <div className="flex items-center justify-between py-1.5 border-t border-zinc-200 my-0.5">
                    <span className="text-zinc-800 font-bold text-xs">Add Driver Tip:</span>
                    <div className="flex items-center gap-1.5">
                      {[5, 10, 15].map((pct) => {
                        const tipAmount = Math.round((subtotal + deliveryFee) * (pct / 100) * 100) / 100;
                        const isSelected = tip > 0 && Math.abs(tip - tipAmount) < 0.02;
                        return (
                          <button
                            key={pct}
                            type="button"
                            onClick={() => setTip(isSelected ? 0 : tipAmount)}
                            className={`px-2.5 py-1.5 rounded-lg text-xs font-black transition-all cursor-pointer ${
                              isSelected
                                ? 'bg-[#FFD100] text-black border-2 border-black shadow-xs'
                                : 'bg-white text-zinc-700 hover:text-black hover:bg-zinc-200 border border-zinc-300'
                            }`}
                            title={isSelected ? 'Click to remove tip' : `Add ${pct}% tip (R${tipAmount.toFixed(2)})`}
                          >
                            {pct}%
                          </button>
                        );
                      })}
                    </div>
                  </div>
                  {tip > 0 && (
                    <div className="flex justify-between text-xs text-black font-bold">
                      <span>Driver Tip</span>
                      <span>+R{tip.toFixed(2)}</span>
                    </div>
                  )}
                </>
              )}
              <div className="flex justify-between items-center text-sm sm:text-base font-black text-black pt-2.5 border-t border-zinc-200">
                <span className="uppercase tracking-wider">Total Due</span>
                <span className="text-lg font-black text-black bg-[#FFD100] px-3 py-1 rounded-xl border border-black/10">
                  R{grandTotal.toFixed(2)}
                </span>
              </div>

              {orderMode === 'delivery' && subtotal > 0 && (
                <div className="mt-2 px-3 py-2 rounded-xl bg-emerald-50 border border-emerald-200/90 flex items-center justify-between gap-2 text-[11px] sm:text-xs">
                  <span className="inline-flex items-center gap-1.5 font-bold text-emerald-900 min-w-0">
                    <Check className="w-3.5 h-3.5 text-emerald-600 stroke-[3] shrink-0" />
                    <span className="truncate">Direct Delivery Savings (10% vs. apps)</span>
                  </span>
                  <span className="font-black text-emerald-700 whitespace-nowrap shrink-0">
                    ~R{(subtotal * 0.1).toFixed(2)} saved
                  </span>
                </div>
              )}
            </div>

            {(() => {
              const hasOutOfStockItem = items.some((i) => isItemOutOfStock(i.menuItem.id));
              const canSwitchToCollection =
                !isSelectedModeOpen && orderMode === 'delivery' && operatingHours.collection.isOpen;
              const isDisabled = hasOutOfStockItem || (!isSelectedModeOpen && !canSwitchToCollection);

              const buttonLabel = hasOutOfStockItem
                ? 'REMOVE SOLD OUT ITEMS TO PROCEED'
                : canSwitchToCollection
                ? 'SWITCH TO COLLECTION (OPEN UNTIL 19:45)'
                : !isSelectedModeOpen
                ? operatingHours.collection.reason === 'before_opening'
                  ? 'ONLINE ORDERS OPEN AT 09:00'
                  : 'ONLINE ORDERS CLOSED • OPENS 09:00'
                : 'PROCEED TO CHECKOUT';

              return (
                <button
                  type="button"
                  disabled={isDisabled}
                  onClick={() => {
                    if (hasOutOfStockItem) return;
                    if (canSwitchToCollection) {
                      setOrderMode('collection');
                      return;
                    }
                    if (!isSelectedModeOpen) return;
                    setIsCartOpen(false);
                    onOpenCheckout();
                  }}
                  className={`w-full py-4 px-5 rounded-2xl font-black text-sm sm:text-base tracking-wide shadow-md transition-all flex items-center justify-center gap-2 border-2 ${
                    isDisabled
                      ? 'bg-zinc-200 text-zinc-500 border-zinc-300 cursor-not-allowed select-none'
                      : 'bg-[#FFD100] hover:bg-[#e6bd00] text-black border-black cursor-pointer hover:shadow-lg'
                  }`}
                >
                  <span>{buttonLabel}</span>
                  {!isDisabled && <ArrowRight className="w-4 h-4 stroke-[3]" />}
                </button>
              );
            })()}

            <button
              type="button"
              onClick={() => setIsCartOpen(false)}
              className="w-full py-2 text-center text-xs font-bold text-zinc-600 hover:text-black transition-colors flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Add More Items to Order</span>
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
