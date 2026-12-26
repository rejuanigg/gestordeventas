<?php

namespace App\Http\Controllers;

use App\Enums\OrderStatus;
use App\Exceptions\BusinessException;
use App\Http\Requests\Product\ProductOrdersRequest;
use App\Http\Requests\Product\StoreProductRequest;
use App\Http\Requests\Product\UpdateProductRequest;
use App\Http\Resources\OrderResource;
use App\Http\Resources\ProductResource;
use App\Models\Product;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;
use Illuminate\Support\Facades\DB;

class ProductController extends Controller
{
    public function index(Request $request): AnonymousResourceCollection
    {
        $products = Product::with('fruits')
            ->when($request->has('active'), fn ($q) => $q->where('active', $request->boolean('active')))
            ->orderBy('name')
            ->get();

        return ProductResource::collection($products);
    }

    public function store(StoreProductRequest $request): JsonResponse
    {
        $product = DB::transaction(function () use ($request) {
            $data = $request->validated();
            $product = Product::create([
                'name' => $data['name'],
                'price' => $data['price'],
                'active' => $data['active'] ?? true,
            ]);
            $product->fruits()->createMany(
                collect($data['fruits'])->map(fn ($name) => ['name' => trim($name)])->all()
            );

            return $product;
        });

        return (new ProductResource($product->load('fruits')))->response()->setStatusCode(201);
    }

    public function show(Product $product): ProductResource
    {
        return new ProductResource($product->load('fruits'));
    }

    /** Edita datos y/o agrega/quita frutas. Los pedidos existentes no cambian. */
    public function update(UpdateProductRequest $request, Product $product): ProductResource
    {
        DB::transaction(function () use ($request, $product) {
            $data = $request->validated();

            $product->update(collect($data)->only(['name', 'price', 'active'])->all());

            $existing = $product->fruits()->pluck('name')->map(fn ($n) => mb_strtolower($n))->all();
            foreach ($data['add_fruits'] ?? [] as $name) {
                $name = trim($name);
                if (! in_array(mb_strtolower($name), $existing, true)) {
                    $product->fruits()->create(['name' => $name]);
                    $existing[] = mb_strtolower($name);
                }
            }

            if (! empty($data['remove_fruits'])) {
                $product->fruits()->whereIn('id', $data['remove_fruits'])->delete();
            }
        });

        return new ProductResource($product->refresh()->load('fruits'));
    }

    /** Los productos no se borran: se desactivan para conservar el historial. */
    public function deactivate(Product $product): ProductResource
    {
        $product->update(['active' => false]);

        return new ProductResource($product->load('fruits'));
    }

    public function activate(Product $product): ProductResource
    {
        $product->update(['active' => true]);

        return new ProductResource($product->load('fruits'));
    }

    public function pendingOrders(ProductOrdersRequest $request, Product $product): AnonymousResourceCollection
    {
        return $this->ordersOf($request, $product, [OrderStatus::Pendiente]);
    }

    public function historyOrders(ProductOrdersRequest $request, Product $product): AnonymousResourceCollection
    {
        $statuses = $request->filled('status')
            ? [OrderStatus::from($request->validated('status'))]
            : [OrderStatus::Entregado, OrderStatus::Cancelado];

        return $this->ordersOf($request, $product, $statuses);
    }

    /** @param list<OrderStatus> $statuses */
    private function ordersOf(ProductOrdersRequest $request, Product $product, array $statuses): AnonymousResourceCollection
    {
        $orders = $product->orders()
            ->with(['product', 'fruits', 'payment'])
            ->whereIn('status', $statuses)
            ->when($request->filled('from'), fn ($q) => $q->whereDate('delivery_date', '>=', $request->validated('from')))
            ->when($request->filled('to'), fn ($q) => $q->whereDate('delivery_date', '<=', $request->validated('to')))
            ->orderByDesc('delivery_date')->orderByDesc('id')
            ->paginate($request->integer('per_page', 15));

        return OrderResource::collection($orders);
    }
}
