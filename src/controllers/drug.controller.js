import Drug from "../models/Drug.model.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { ApiError } from "../utils/ApiError.js";
import { ApiResponse } from "../utils/ApiResponse.js";
import { createAuditLog } from "../services/audit.service.js";
import { sendLowStockAlert } from "../services/email.service.js";
import logger from "../utils/logger.js";

/**
 * Create a new drug in inventory
 * Access: Admin, Pharmacist
 */
export const createDrug = asyncHandler(async (req, res) => {
  const {
    name,
    category,
    quantity,
    price,
    expiryDate,
    lowStockThreshold,
    unit,
    description,
  } = req.body;

  // Prevent exact duplicate name (case-insensitive)
  const existing = await Drug.findOne({
    name: { $regex: new RegExp(`^${name}$`, "i") },
    isActive: true,
  });

  if (existing) {
    throw new ApiError(400, "A drug with this name already exists");
  }

  const drug = await Drug.create({
    name,
    category,
    quantity,
    price,
    expiryDate: new Date(expiryDate),
    lowStockThreshold: lowStockThreshold ?? 10,
    unit: unit || "tablets",
    description,
    createdBy: req.user._id,
  });

  createAuditLog({
    action: "CREATE",
    resourceType: "Drug",
    resourceId: drug._id,
    performedBy: req.user._id,
    req,
    metadata: { name, quantity },
  });

  // Check low stock immediately after creation
  if (drug.quantity <= drug.lowStockThreshold) {
    sendLowStockAlert(drug).catch(() => {});
  }

  logger.info("Drug created", { drugId: drug._id, name: drug.name });

  res
    .status(201)
    .json(new ApiResponse(201, drug, "Drug added to inventory successfully"));
});

/**
 * List drugs with search, category filter, low-stock filter, pagination
 */
export const getDrugs = asyncHandler(async (req, res) => {
  const { page, limit, search, category, lowStock } = req.query;

  const filter = { isActive: true };

  if (search) {
    filter.$or = [
      { name: { $regex: search, $options: "i" } },
      { description: { $regex: search, $options: "i" } },
    ];
  }

  if (category) filter.category = category;

  if (lowStock === true) {
    // quantity <= lowStockThreshold
    filter.$expr = { $lte: ["$quantity", "$lowStockThreshold"] };
  }

  const skip = (page - 1) * limit;

  const [drugs, total] = await Promise.all([
    Drug.find(filter)
      .populate("createdBy", "name email role")
      .sort({ name: 1 })
      .skip(skip)
      .limit(limit)
      .lean({ virtuals: true }),
    Drug.countDocuments(filter),
  ]);

  res.status(200).json(
    new ApiResponse(
      200,
      {
        drugs,
        pagination: {
          page,
          limit,
          total,
          pages: Math.ceil(total / limit) || 1,
        },
      },
      "Drugs fetched successfully"
    )
  );
});

/**
 * Get single drug
 */
export const getDrugById = asyncHandler(async (req, res) => {
  const drug = await Drug.findOne({ _id: req.params.id, isActive: true })
    .populate("createdBy", "name email role")
    .lean({ virtuals: true });

  if (!drug) {
    throw new ApiError(404, "Drug not found");
  }

  res
    .status(200)
    .json(new ApiResponse(200, drug, "Drug fetched successfully"));
});

/**
 * Update drug details (not for stock adjustments – use adjustStock)
 */
export const updateDrug = asyncHandler(async (req, res) => {
  const drug = await Drug.findOne({ _id: req.params.id, isActive: true });

  if (!drug) {
    throw new ApiError(404, "Drug not found");
  }

  const allowedFields = [
    "name",
    "category",
    "price",
    "expiryDate",
    "lowStockThreshold",
    "unit",
    "description",
    "isActive",
  ];

  allowedFields.forEach((field) => {
    if (req.body[field] !== undefined) {
      if (field === "expiryDate") {
        drug[field] = new Date(req.body[field]);
      } else {
        drug[field] = req.body[field];
      }
    }
  });

  // Quantity is intentionally excluded from general update.
  // Use the dedicated adjustStock endpoint for stock changes.

  await drug.save();

  createAuditLog({
    action: "UPDATE",
    resourceType: "Drug",
    resourceId: drug._id,
    performedBy: req.user._id,
    req,
    metadata: { updatedFields: Object.keys(req.body) },
  });

  res
    .status(200)
    .json(new ApiResponse(200, drug, "Drug updated successfully"));
});

/**
 * Soft delete drug
 */
export const deleteDrug = asyncHandler(async (req, res) => {
  const drug = await Drug.findOne({ _id: req.params.id, isActive: true });

  if (!drug) {
    throw new ApiError(404, "Drug not found");
  }

  drug.isActive = false;
  await drug.save();

  createAuditLog({
    action: "DELETE",
    resourceType: "Drug",
    resourceId: drug._id,
    performedBy: req.user._id,
    req,
  });

  res
    .status(200)
    .json(new ApiResponse(200, null, "Drug deactivated successfully"));
});

/**
 * Adjust stock (increase or decrease)
 * Positive quantity = restock
 * Negative quantity = reduce (e.g. damage, expiry write-off)
 * Access: Admin, Pharmacist
 */
export const adjustStock = asyncHandler(async (req, res) => {
  const { quantity, reason } = req.body;

  const drug = await Drug.findOne({ _id: req.params.id, isActive: true });

  if (!drug) {
    throw new ApiError(404, "Drug not found");
  }

  const newQuantity = drug.quantity + quantity;

  if (newQuantity < 0) {
    throw new ApiError(
      400,
      `Insufficient stock. Current quantity: ${drug.quantity}`
    );
  }

  drug.quantity = newQuantity;
  await drug.save();

  createAuditLog({
    action: "STOCK_ADJUST",
    resourceType: "Drug",
    resourceId: drug._id,
    performedBy: req.user._id,
    req,
    metadata: {
      change: quantity,
      newQuantity,
      reason: reason || null,
    },
  });

  // Trigger low stock alert if needed
  if (drug.quantity <= drug.lowStockThreshold) {
    sendLowStockAlert(drug).catch(() => {});
  }

  logger.info("Stock adjusted", {
    drugId: drug._id,
    name: drug.name,
    change: quantity,
    newQuantity,
  });

  res
    .status(200)
    .json(new ApiResponse(200, drug, "Stock adjusted successfully"));
});
