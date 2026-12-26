package com.peithyra.api.debate.internal.adapters.web.dto;

import jakarta.validation.constraints.Min;

public record EndTurnRequest(
        @Min(1) int turnNumber,
        @Min(1) int interventionNumber
) {
}
