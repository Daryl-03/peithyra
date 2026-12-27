package com.peithyra.api.debate.internal.application.dto;

import java.time.Instant;

public record ActiveTurnDetails(int turnNumber, int interventionNumber, Instant startedAt) {
}
