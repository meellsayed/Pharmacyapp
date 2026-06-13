export const errorHandler = (error, _req, res, _next) => {
    const statusCode = res.statusCode >= 400 ? res.statusCode : 500;
    const message = error instanceof Error ? error.message : "Internal server error";
    res.status(statusCode).json({
        success: false,
        message,
    });
};
