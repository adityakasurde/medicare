package com.medicare.exception;

import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.http.converter.HttpMessageNotReadableException;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.web.bind.MethodArgumentNotValidException;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;
import org.springframework.web.method.annotation.MethodArgumentTypeMismatchException;

import java.util.Map;
import java.util.NoSuchElementException;

@RestControllerAdvice
public class ApiExceptionHandler {

    @ExceptionHandler({IllegalArgumentException.class, IllegalStateException.class})
    public ResponseEntity<?> badRequest(RuntimeException e) {
        return ResponseEntity.badRequest().body(Map.of(
                "success", false,
                "status", 400,
                "error", "Bad Request",
                "message", e.getMessage() == null ? "Bad Request" : e.getMessage()
        ));
    }

    @ExceptionHandler(NoSuchElementException.class)
    public ResponseEntity<?> notFound(NoSuchElementException e) {
        String msg = e.getMessage() != null ? e.getMessage() : "Requested resource was not found";
        return ResponseEntity.status(HttpStatus.NOT_FOUND).body(Map.of(
                "success", false,
                "status", 404,
                "error", "Not Found",
                "message", msg
        ));
    }

    @ExceptionHandler(MethodArgumentNotValidException.class)
    public ResponseEntity<?> validation(MethodArgumentNotValidException e) {
        String msg = e.getBindingResult().getFieldError() != null
                ? e.getBindingResult().getFieldError().getDefaultMessage()
                : "Validation failed";
        return ResponseEntity.badRequest().body(Map.of(
                "success", false,
                "status", 400,
                "error", "Bad Request",
                "message", msg
        ));
    }

    @ExceptionHandler({HttpMessageNotReadableException.class, MethodArgumentTypeMismatchException.class})
    public ResponseEntity<?> malformedInput(Exception e) {
        return ResponseEntity.badRequest().body(Map.of(
                "success", false,
                "status", 400,
                "error", "Bad Request",
                "message", "Malformed request body or invalid parameter type"
        ));
    }

    @ExceptionHandler(DataIntegrityViolationException.class)
    public ResponseEntity<?> dataIntegrity(DataIntegrityViolationException e) {
        return ResponseEntity.status(HttpStatus.CONFLICT).body(Map.of(
                "success", false,
                "status", 409,
                "error", "Conflict",
                "message", "Database constraint conflict. Record may already exist or is referenced elsewhere."
        ));
    }

    @ExceptionHandler(AccessDeniedException.class)
    public void accessDenied(AccessDeniedException e) throws AccessDeniedException {
        // Rethrow so Spring Security properly sends HTTP 403 Forbidden
        throw e;
    }

    @ExceptionHandler(Exception.class)
    public ResponseEntity<?> genericError(Exception e) {
        return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR).body(Map.of(
                "success", false,
                "status", 500,
                "error", "Internal Server Error",
                "message", "An unexpected error occurred. Please try again later."
        ));
    }
}
