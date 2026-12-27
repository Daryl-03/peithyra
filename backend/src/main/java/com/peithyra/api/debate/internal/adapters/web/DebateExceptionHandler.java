package com.peithyra.api.debate.internal.adapters.web;

import com.peithyra.api.debate.internal.adapters.web.dto.ApiErrorResponse;
import com.peithyra.api.debate.internal.application.exception.DebateAlreadyOngoingException;
import com.peithyra.api.debate.internal.application.exception.DebateNotFoundException;
import com.peithyra.api.debate.internal.application.exception.MessageNotFoundException;
import com.peithyra.api.debate.internal.domain.exceptions.DebateCreatorRequiredException;
import com.peithyra.api.debate.internal.domain.exceptions.DebateCreatorCannotLeaveException;
import com.peithyra.api.debate.internal.domain.exceptions.DebateNotWaitingException;
import com.peithyra.api.debate.internal.domain.exceptions.DebateNotOngoingException;
import com.peithyra.api.debate.internal.domain.exceptions.NotParticipantTurnException;
import com.peithyra.api.debate.internal.domain.exceptions.TurnNotActiveException;
import com.peithyra.api.debate.internal.domain.exceptions.InvalidMessageContentException;
import com.peithyra.api.debate.internal.domain.exceptions.DebateNotJoinableException;
import com.peithyra.api.debate.internal.domain.exceptions.DebateSideFullException;
import com.peithyra.api.debate.internal.domain.exceptions.ParticipantAlreadyJoinedException;
import com.peithyra.api.debate.internal.domain.exceptions.DebateNotWaitingForReadyException;
import com.peithyra.api.debate.internal.domain.exceptions.ParticipantNotFoundException;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;

@RestControllerAdvice
public class DebateExceptionHandler {

    @ExceptionHandler(DebateSideFullException.class)
    public ResponseEntity<ApiErrorResponse> handleDebateSideFullException(DebateSideFullException ex) {
        return ResponseEntity.status(409).body(new ApiErrorResponse("DEBATE_SIDE_FULL", ex.getMessage()));
    }

    @ExceptionHandler(ParticipantAlreadyJoinedException.class)
    public ResponseEntity<ApiErrorResponse> handleParticipantAlreadyJoinedException(ParticipantAlreadyJoinedException ex) {
        return ResponseEntity.status(409).body(new ApiErrorResponse("PARTICIPANT_ALREADY_JOINED", ex.getMessage()));
    }

    @ExceptionHandler(DebateAlreadyOngoingException.class)
    public ResponseEntity<ApiErrorResponse> handleDebateAlreadyOngoingException(DebateAlreadyOngoingException ex) {
        ApiErrorResponse errorResponse = new ApiErrorResponse("DEBATE_ALREADY_ONGOING", ex.getMessage());
        return ResponseEntity.status(409).body(errorResponse);
    }

    @ExceptionHandler(DebateNotFoundException.class)
    public ResponseEntity<ApiErrorResponse> handleDebateNotFoundException(com.peithyra.api.debate.internal.application.exception.DebateNotFoundException ex) {
        ApiErrorResponse errorResponse = new ApiErrorResponse("DEBATE_NOT_FOUND", ex.getMessage());
        return ResponseEntity.status(404).body(errorResponse);
    }

    @ExceptionHandler(MessageNotFoundException.class)
    public ResponseEntity<ApiErrorResponse> handleMessageNotFoundException(MessageNotFoundException ex) {
        return ResponseEntity.status(404).body(new ApiErrorResponse("MESSAGE_NOT_FOUND", ex.getMessage()));
    }

    @ExceptionHandler(DebateNotJoinableException.class)
    public ResponseEntity<ApiErrorResponse> handleDebateNotJoinableException(DebateNotJoinableException ex) {
        ApiErrorResponse errorResponse = new ApiErrorResponse("DEBATE_NOT_JOINABLE", ex.getMessage());
        return ResponseEntity.status(409).body(errorResponse);
    }
    @ExceptionHandler(DebateNotWaitingForReadyException.class)
    public ResponseEntity<ApiErrorResponse> handleDebateNotWaitingForReadyException(DebateNotWaitingForReadyException ex) {
        return ResponseEntity.status(409).body(new ApiErrorResponse("DEBATE_NOT_WAITING_FOR_READY", ex.getMessage()));
    }

    @ExceptionHandler(ParticipantNotFoundException.class)
    public ResponseEntity<ApiErrorResponse> handleParticipantNotFoundException(ParticipantNotFoundException ex) {
        return ResponseEntity.status(403).body(new ApiErrorResponse("PARTICIPANT_NOT_FOUND", ex.getMessage()));
    }

    @ExceptionHandler(DebateCreatorRequiredException.class)
    public ResponseEntity<ApiErrorResponse> handleDebateCreatorRequiredException(DebateCreatorRequiredException ex) {
        return ResponseEntity.status(403).body(new ApiErrorResponse("DEBATE_CREATOR_REQUIRED", ex.getMessage()));
    }

    @ExceptionHandler(DebateCreatorCannotLeaveException.class)
    public ResponseEntity<ApiErrorResponse> handleDebateCreatorCannotLeaveException(DebateCreatorCannotLeaveException ex) {
        return ResponseEntity.status(409).body(new ApiErrorResponse("DEBATE_CREATOR_CANNOT_LEAVE", ex.getMessage()));
    }

    @ExceptionHandler(DebateNotWaitingException.class)
    public ResponseEntity<ApiErrorResponse> handleDebateNotWaitingException(DebateNotWaitingException ex) {
        return ResponseEntity.status(409).body(new ApiErrorResponse("DEBATE_NOT_WAITING", ex.getMessage()));
    }

    @ExceptionHandler(DebateNotOngoingException.class)
    public ResponseEntity<ApiErrorResponse> handleDebateNotOngoingException(DebateNotOngoingException ex) {
        return ResponseEntity.status(409).body(new ApiErrorResponse("DEBATE_NOT_ONGOING", ex.getMessage()));
    }

    @ExceptionHandler(NotParticipantTurnException.class)
    public ResponseEntity<ApiErrorResponse> handleNotParticipantTurnException(NotParticipantTurnException ex) {
        return ResponseEntity.status(403).body(new ApiErrorResponse("NOT_PARTICIPANT_TURN", ex.getMessage()));
    }

    @ExceptionHandler(TurnNotActiveException.class)
    public ResponseEntity<ApiErrorResponse> handleTurnNotActiveException(TurnNotActiveException ex) {
        return ResponseEntity.status(409).body(new ApiErrorResponse("TURN_NOT_ACTIVE", ex.getMessage()));
    }

    @ExceptionHandler(InvalidMessageContentException.class)
    public ResponseEntity<ApiErrorResponse> handleInvalidMessageContentException(InvalidMessageContentException ex) {
        return ResponseEntity.status(400).body(new ApiErrorResponse("INVALID_MESSAGE_CONTENT", ex.getMessage()));
    }

}
