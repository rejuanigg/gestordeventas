<?php

namespace App\Http\Controllers;

use App\Enums\PaymentMethod;
use App\Http\Requests\Order\AddFruitRequest;
use App\Http\Requests\Order\CheckFruitRequest;
use App\Http\Requests\Order\DeliverOrderRequest;
use App\Http\Requests\Order\IndexOrderRequest;
use App\Http\Requests\Order\PayOrderRequest;
use App\Http\Requests\Order\StoreOrderRequest;
use App\Http\Requests\Order\UpdateOrderRequest;
use App\Http\Resources\OrderFruitResource;
use App\Http\Resources\OrderResource;
use App\Models\Order;
use App\Models\OrderFruit;
use App\Services\OrderService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;

class OrderController extends Controller
{
    public function __construct(private OrderService $orders) {}

    public function index(IndexOrderRequest $request): AnonymousResourceCollection
    {
        $orders = Order::with(['product', 'fruits', 'payment'])
            ->when($request->filled('status'), fn ($q) => $q->where('status', $request->validated('status')))
            ->when($request->filled('product_id'), fn ($q) => $q->where('product_id', $request->validated('product_id')))
            ->when($request->filled('customer'), fn ($q) => $q->where('customer_name', 'like', '%'.$request->validated('customer').'%'))
            ->when($request->filled('from'), fn ($q) => $q->whereDate('delivery_date', '>=', $request->validated('from')))
            ->when($request->filled('to'), fn ($q) => $q->whereDate('delivery_date', '<=', $request->validated('to')))
            ->orderByDesc('delivery_date')->orderByDesc('id')
            ->paginate($request->integer('per_page', 15));

        return OrderResource::collection($orders);
    }

    public function store(StoreOrderRequest $request): JsonResponse
    {
        $order = $this->orders->create($request->validated());

        return (new OrderResource($order))->response()->setStatusCode(201);
    }

    public function show(Order $order): OrderResource
    {
        return new OrderResource($order->load(['product', 'fruits', 'payment']));
    }

    public function update(UpdateOrderRequest $request, Order $order): OrderResource
    {
        return new OrderResource($this->orders->update($order, $request->validated()));
    }

    public function addFruit(AddFruitRequest $request, Order $order): JsonResponse
    {
        $fruit = $this->orders->addExtraFruit($order, $request->validated('name'));

        return (new OrderFruitResource($fruit))->response()->setStatusCode(201);
    }

    public function checkFruit(CheckFruitRequest $request, Order $order, OrderFruit $fruit): OrderFruitResource
    {
        return new OrderFruitResource($this->orders->setFruitChecked($order, $fruit, $request->boolean('checked')));
    }

    public function deliver(DeliverOrderRequest $request, Order $order): OrderResource
    {
        return new OrderResource($this->orders->deliver($order, $request->boolean('confirm')));
    }

    public function cancel(Order $order): OrderResource
    {
        return new OrderResource($this->orders->cancel($order));
    }

    public function pay(PayOrderRequest $request, Order $order): OrderResource
    {
        return new OrderResource(
            $this->orders->pay($order, PaymentMethod::from($request->validated('method')))
        );
    }
}
